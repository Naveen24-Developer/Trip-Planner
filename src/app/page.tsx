'use client';

import ChatInterface from '@/components/ChatInterface';

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      {/* Subtle background gradient */}
      <div className="fixed inset-0 bg-gradient-to-br from-gray-50 via-white to-gray-100 -z-10" />
      
      {/* Decorative elements */}
      <div className="fixed top-0 left-0 w-72 h-72 bg-gradient-to-br from-blue-100/20 to-purple-100/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="fixed bottom-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-100/20 to-pink-100/20 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      
      <ChatInterface />
    </main>
  );
}