
export interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  isTyping?: boolean;
  isFinal?: boolean; // For live transcription
  videoUrl?: string; // For embedding videos like the virtual tour
  links?: { text: string; url: string }[]; // For clickable links
  mapUrl?: string; // For embedding Google Maps
  rating?: number; // For user feedback
}