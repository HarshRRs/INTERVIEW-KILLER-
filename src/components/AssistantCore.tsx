import React, { useMemo } from 'react';
import '../styles/AssistantCore.css';

interface AssistantCoreProps {
    isGenerating: boolean;
    isListening: boolean;
    statusText: string;
}

const AssistantCore: React.FC<AssistantCoreProps> = ({
    isGenerating,
    isListening,
    statusText
}) => {
    // Generate random floating particles for the holographic effect
    const particles = useMemo(() => {
        return Array.from({ length: 12 }).map((_, i) => ({
            id: i,
            size: Math.random() * 3 + 1,
            left: Math.random() * 100,
            top: Math.random() * 100,
            duration: Math.random() * 5 + 3,
            delay: Math.random() * 2,
        }));
    }, []);

    return (
        <div className={`assistant-core-container ${isGenerating ? 'active' : ''}`}>
            <div className="holo-orb-wrapper">
                <div className="holo-orb">
                    <div className="orb-layer layer-1"></div>
                    <div className="orb-layer layer-2"></div>
                    <div className="orb-layer layer-3"></div>
                    <div className="orb-inner-glow"></div>
                </div>

                {/* Floating holographic particles */}
                {particles.map((p) => (
                    <div
                        key={p.id}
                        className="holo-particle"
                        style={{
                            width: `${p.size}px`,
                            height: `${p.size}px`,
                            left: `${p.left}%`,
                            top: `${p.top}%`,
                            animationDuration: `${p.duration}s`,
                            animationDelay: `${p.delay}s`,
                        } as React.CSSProperties}
                    />
                ))}
            </div>

            <div className="assistant-status-overlay">
                <span className="text-label">System Status</span>
                <div className="status-badge-container">
                    <div className={`status-pulse ${isListening ? 'listening' : ''}`}></div>
                    <span className="status-text-highlight">{statusText}</span>
                </div>
            </div>
        </div>
    );
};

export default AssistantCore;
