import { desktopCapturer, DesktopCapturerSource } from 'electron';

export interface AudioSourceMetadata {
  id: string;
  name: string;
  thumbnail?: string;
}

export async function getAudioSources(): Promise<AudioSourceMetadata[]> {
  try {
    const sources: DesktopCapturerSource[] = await desktopCapturer.getSources({
      types: ['window', 'screen'],
      thumbnailSize: { width: 150, height: 150 },
      fetchWindowIcons: true
    });

    return sources.map(source => ({
      id: source.id,
      name: source.name,
      thumbnail: source.thumbnail?.toDataURL()
    }));
  } catch (error) {
    console.error('Failed to get audio sources:', error);
    return [];
  }
}
