import ChatInterface from '@/components/chat/chat-interface';

export default function ChatPage({ params }: { params: { id: string } }) {
  return (
    <div className="container mx-auto max-w-4xl px-0 md:px-6 py-4 h-[calc(100vh-112px)]">
        <ChatInterface chatId={params.id} />
    </div>
  );
}
