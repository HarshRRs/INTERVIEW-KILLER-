import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Stripe from 'stripe';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import winston from 'winston';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2023-10-16' });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Auth middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'secret', (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// API Key middleware
const validateApiKey = async (req: any, res: any, next: any) => {
  const apiKey = req.headers['x-api-key'];
  
  if (!apiKey) {
    return res.status(401).json({ error: 'API key required' });
  }

  const keyRecord = await prisma.apiKey.findUnique({
    where: { key: apiKey as string },
    include: { user: { include: { subscription: true } } }
  });

  if (!keyRecord || !keyRecord.isActive) {
    return res.status(401).json({ error: 'Invalid API key' });
  }

  // Check subscription status
  if (keyRecord.user.subscription?.status !== 'ACTIVE') {
    return res.status(403).json({ error: 'Subscription expired or inactive' });
  }

  // Check usage limits for FREE plan
  if (keyRecord.user.subscription.plan === 'FREE' && keyRecord.monthlyUsed >= keyRecord.monthlyLimit) {
    return res.status(429).json({ 
      error: 'Monthly limit reached. Upgrade to PRO for unlimited access.',
      upgradeUrl: `${process.env.FRONTEND_URL}/upgrade`
    });
  }

  req.apiKey = keyRecord;
  next();
};

// ========== AUTH ROUTES ==========

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(6),
      name: z.string().optional()
    });

    const { email, password, name } = schema.parse(req.body);

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        subscription: {
          create: {
            plan: 'FREE',
            status: 'ACTIVE'
          }
        },
        apiKeys: {
          create: {
            key: `ic_${uuidv4().replace(/-/g, '')}`,
            monthlyLimit: 100
          }
        }
      },
      include: { subscription: true, apiKeys: true }
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    logger.info(`New user registered: ${email}`);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        plan: user.subscription?.plan,
        apiKey: user.apiKeys[0]?.key
      }
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(400).json({ error: 'Invalid request' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string()
    });

    const { email, password } = schema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: { subscription: true, apiKeys: true }
    });

    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        plan: user.subscription?.plan,
        apiKey: user.apiKeys[0]?.key
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(400).json({ error: 'Invalid request' });
  }
});

// ========== SUBSCRIPTION ROUTES ==========

// Get subscription status
app.get('/api/subscription', authenticateToken, async (req: any, res) => {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId: req.user.userId }
    });
    
    const usage = await prisma.usageLog.aggregate({
      where: {
        userId: req.user.userId,
        createdAt: {
          gte: new Date(new Date().setDate(1)) // Current month
        }
      },
      _sum: { tokensUsed: true }
    });

    res.json({
      plan: subscription?.plan || 'FREE',
      status: subscription?.status || 'ACTIVE',
      currentPeriodEnd: subscription?.currentPeriodEnd,
      usage: usage._sum.tokensUsed || 0
    });
  } catch (error) {
    logger.error('Subscription fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create Stripe checkout session
app.post('/api/subscription/checkout', authenticateToken, async (req: any, res) => {
  try {
    const { priceId } = req.body;
    
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { subscription: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create Stripe customer if not exists
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user.id }
      });
      customerId = customer.id;
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId }
      });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: 'subscription',
      success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/cancel`,
      metadata: { userId: user.id }
    });

    res.json({ url: session.url });
  } catch (error) {
    logger.error('Checkout error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Stripe webhook
app.post('/api/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig as string,
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      
      if (userId) {
        await prisma.subscription.update({
          where: { userId },
          data: {
            plan: 'PRO',
            status: 'ACTIVE',
            stripeSubscriptionId: session.subscription as string,
            stripePriceId: session.line_items?.data[0]?.price?.id,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          }
        });
        
        // Update API key to unlimited
        await prisma.apiKey.updateMany({
          where: { userId },
          data: { monthlyLimit: 1000000 } // Effectively unlimited
        });
        
        logger.info(`User ${userId} upgraded to PRO`);
      }
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Webhook error:', error);
    res.status(400).json({ error: 'Webhook error' });
  }
});

// ========== AI API ROUTES ==========

// Generate answer (main endpoint)
app.post('/api/ai/answer', validateApiKey, async (req: any, res) => {
  try {
    const schema = z.object({
      question: z.string().min(1),
      context: z.object({
        resume: z.string().optional(),
        jobDescription: z.string().optional(),
        companyResearch: z.string().optional()
      }).optional(),
      conversationHistory: z.array(z.object({
        question: z.string(),
        answer: z.string()
      })).optional(),
      isDeveloperMode: z.boolean().optional()
    });

    const { question, context, conversationHistory, isDeveloperMode } = schema.parse(req.body);

    // Build prompt
    const prompt = buildPrompt(question, context, conversationHistory, isDeveloperMode);

    // Call Gemini
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const answer = result.response.text();

    // Log usage
    await prisma.usageLog.create({
      data: {
        userId: req.apiKey.userId,
        endpoint: '/api/ai/answer',
        tokensUsed: estimateTokens(prompt + answer),
        cost: estimateCost(prompt + answer),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      }
    });

    // Update API key usage
    await prisma.apiKey.update({
      where: { id: req.apiKey.id },
      data: { 
        monthlyUsed: { increment: 1 },
        lastUsedAt: new Date()
      }
    });

    res.json({ answer, success: true });
  } catch (error) {
    logger.error('AI generation error:', error);
    res.status(500).json({ error: 'Failed to generate answer' });
  }
});

// Helper functions
function buildPrompt(
  question: string,
  context?: any,
  history?: any[],
  isDevMode?: boolean
): string {
  const parts: string[] = [];
  
  if (isDevMode) {
    parts.push('You are a Senior Software Engineer helping with a coding interview.');
  } else {
    parts.push('You are an elite interview coach. Use STAR method for behavioral questions.');
  }
  
  if (context?.resume) {
    parts.push(`Candidate Resume: ${context.resume.slice(0, 1000)}`);
  }
  
  if (context?.jobDescription) {
    parts.push(`Job Description: ${context.jobDescription.slice(0, 500)}`);
  }
  
  if (context?.companyResearch) {
    parts.push(`Company Info: ${context.companyResearch}`);
  }
  
  if (history?.length) {
    parts.push('Recent conversation:');
    history.slice(-3).forEach(h => {
      parts.push(`Q: ${h.question}`);
      parts.push(`A: ${h.answer}`);
    });
  }
  
  parts.push(`Current Question: ${question}`);
  parts.push(isDevMode 
    ? 'Provide optimized code solution with complexity analysis.'
    : 'Give a concise, professional answer (75-100 words). Use STAR method for behavioral questions.'
  );
  
  return parts.join('\n\n');
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function estimateCost(text: string): number {
  const tokens = estimateTokens(text);
  return (tokens / 1000) * 0.001; // $0.001 per 1K tokens (Gemini Flash)
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});
