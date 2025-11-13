const CACHE_NAME = 'kiit-ai-counselor-v2';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/index.tsx',
  '/vite.svg',
  '/metadata.json',
  '/App.tsx',
  '/types.ts',
  '/constants.ts',
  '/services/geminiService.ts',
  '/hooks/useLiveChat.ts',
  '/components/MainView.tsx',
  '/components/Header.tsx',
  '/components/Chatbot.tsx',
  '/components/VoiceAssistant.tsx',
  '/components/ChatMessage.tsx',
  '/components/Menu.tsx',
  '/components/StarRating.tsx',
  '/components/icons/AIAssistantIcon.tsx',
  '/components/icons/ActivitiesIcon.tsx',
  '/components/icons/AdmissionIcon.tsx',
  '/components/icons/BotIcon.tsx',
  '/components/icons/ChatIcon.tsx',
  '/components/icons/ChevronDownIcon.tsx',
  '/components/icons/ChevronUpIcon.tsx',
  '/components/icons/CloseIcon.tsx',
  '/components/icons/FeeIcon.tsx',
  '/components/icons/LinkIcon.tsx',
  '/components/icons/MicrophoneIcon.tsx',
  '/components/icons/PlayIcon.tsx',
  '/components/icons/SafetyIcon.tsx',
  '/components/icons/SearchIcon.tsx',
  '/components/icons/SendIcon.tsx',
  '/components/icons/SpeakerIcon.tsx',
  '/components/icons/StarIcon.tsx',
  '/components/icons/TourIcon.tsx',
  '/components/icons/UserIcon.tsx',
  '/components/icons/VisitIcon.tsx',
  '/icon.svg',
  '/manifest.json',
  // External resources
  'https://cdn.tailwindcss.com',
  'https://aistudiocdn.com/react@^19.2.0',
  'https://aistudiocdn.com/react-dom@^19.2.0/',
  'https://aistudiocdn.com/@google/genai@^1.27.0'
];

// Install the service worker and cache all the app's content
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    console.log('[Service Worker] Caching app shell and content');
    try {
        await cache.addAll(URLS_TO_CACHE);
    } catch(err) {
        console.error("Failed to cache resources:", err);
    }
  })());
});

// Fetch content from cache, and if not found, from the network
self.addEventListener('fetch', (e) => {
  e.respondWith((async () => {
    const r = await caches.match(e.request);
    if (r) { return r; }
    try {
        const response = await fetch(e.request);
        const cache = await caches.open(CACHE_NAME);
        cache.put(e.request, response.clone());
        return response;
    } catch (error) {
        console.error("Fetch failed; returning offline page instead.", error);
    }
  })());
});

// Clean up old caches
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keyList) => {
    return Promise.all(keyList.map((key) => {
      if (key !== CACHE_NAME) {
        return caches.delete(key);
      }
    }));
  }));
});
