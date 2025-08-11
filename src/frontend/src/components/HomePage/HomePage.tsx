// src/components/HomePage/HomePage.tsx
import React, { useState } from 'react';
import ChatBox from '../ChatBox/ChatBox';
import { Message } from '../../types/chat.types';
import './HomePage.less';

const HomePage: React.FC = () => {
  const [chatState, setChatState] = useState<{
    messages: Message[];
    isLoading: boolean;
  }>({
    messages: [
      {
        id: '1',
        content: 'Hello! I am your AI assistant. How can I help you today?',
        role: 'assistant',
        timestamp: new Date()
      }
    ],
    isLoading: false
  });

  const handleSendMessage = async (message: string) => {
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      content: message,
      role: 'user',
      timestamp: new Date()
    };

    setChatState(prev => ({
      messages: [...prev.messages, userMessage],
      isLoading: true
    }));

    try {
      // // Simulate API call to AI service
      // await new Promise(resolve => setTimeout(resolve, 1000));
      
      // // Mock AI response - in real app, this would come from your AI service
      // const aiResponse: Message = {
      //   id: (Date.now() + 1).toString(),
      //   content: `I received your message: "${message}". This is a simulated AI response. In a real application, this would come from an AI service like OpenAI, Anthropic, or similar.`,
      //   role: 'assistant',
      //   timestamp: new Date()
      // };

      // setChatState(prev => ({
      //   messages: [...prev.messages, aiResponse],
      //   isLoading: false
      // }));

      // Send user message to backend and stream AI response
      const response = await fetch('http://127.0.0.1:8000/ragapp/question', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'X-Accel-Buffering': 'no'
          // Add any authentication headers if needed
        },
        body: JSON.stringify({ "question": message }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Network response was not ok or streaming is not supported.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let fullContent = '';
      let aiResponseAdded = false;

      // Function to update the chat state incrementally
      const updateMessageContent = (content: string) => {
        setChatState((prev) => {
          const updatedMessages = [...prev.messages];
          const latestMessage = updatedMessages[updatedMessages.length - 1];

          if (latestMessage.role === 'assistant') {
            latestMessage.content = content;
            
          } else {
            // Add a new assistant message if there's no existing one
            const aiResponse: Message = {
              id: (Date.now() + 1).toString(),
              content: content,
              role: 'assistant',
              timestamp: new Date()
            };

            updatedMessages.push(aiResponse);
            aiResponseAdded = true;
          }
          return {
            messages: updatedMessages,
            isLoading: true,
          };
        });
      };

      // Process the stream
      const processStream = async () => {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          let jsonObjects = [];
          let currentChunk = chunk.trim();

          // Handle multiple JSON objects in one chunk
          while (currentChunk) {
            try {
              // Try to parse the current chunk as a complete JSON object
              const parsed = JSON.parse(currentChunk);
              jsonObjects.push(parsed);
              break; // If successful, exit the loop
            } catch (parseError) {
              // If parsing fails, try to find the boundary of the first complete JSON object
              let braceCount = 0;
              let inString = false;
              let escapeNext = false;
              
              for (let i = 0; i < currentChunk.length; i++) {
                const char = currentChunk[i];
                
                if (escapeNext) {
                  escapeNext = false;
                  continue;
                }
                
                if (char === '\\') {
                  escapeNext = true;
                  continue;
                }
                
                if (char === '"' && !escapeNext) {
                  inString = !inString;
                  continue;
                }
                
                if (!inString) {
                  if (char === '{' || char === '[') {
                    braceCount++;
                  } else if (char === '}' || char === ']') {
                    braceCount--;
                  }
                  
                  // If we've closed all braces, we might have a complete object
                  if (braceCount === 0 && (char === '}' || char === ']')) {
                    try {
                      const potentialJson = currentChunk.substring(0, i + 1);
                      const parsed = JSON.parse(potentialJson);
                      jsonObjects.push(parsed);
                      // Update the chunk to the remaining part
                      currentChunk = currentChunk.substring(i + 1).trim();
                      break;
                    } catch (innerError) {
                      // Not a valid JSON yet, continue
                    }
                  }
                }
              }
              
              // If we couldn't parse anything, break to avoid infinite loop
              if (jsonObjects.length === 0) {
                console.warn('Could not parse JSON chunk:', currentChunk);
                break;
              }
            }
          }

          // Process each JSON object
          for (const json of jsonObjects) {
            let html = '';
            if (json.node) {
              html = '<div style="color: gray;"><b>Node: ' + json.node + '</b><div><i>' + json.value + '</i></div></div>';
            } else {
              html = '<div><b>Question: </b>' + json.question + '<div><b>Answer: </b><i>' + json.generation + '</i></div></div>';
            }
            fullContent += html;
          }

          // Update the latest assistant message with the streamed content
          updateMessageContent(fullContent);
        }

        // Finalize the assistant message once streaming is complete
        setChatState((prev) => {
          const updatedMessages = [...prev.messages];
          const latestMessage = updatedMessages[updatedMessages.length - 1];

          if (latestMessage.role === 'assistant') {
            latestMessage.content = fullContent;
            return {
              messages: updatedMessages,
              isLoading: false,
            };
          }

          return {
            ...prev,
            isLoading: false,
          };
        });
      };

      await processStream();
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: 'Sorry, I encountered an error. Please try again.' + (error as any).message,
        role: 'assistant',
        timestamp: new Date()
      };

      setChatState(prev => ({
        messages: [...prev.messages, errorMessage],
        isLoading: false
      }));
    }
  };

  return (
    <div className="home-page">
      <header className="header">
        <h1>AI Adaptive Rag Assistant</h1>
        <p>Ask me anything and I'll use the RAG data or search from web!</p>
      </header>
      
      <main className="main-content">
        <div className="chat-container">
          <ChatBox
            messages={chatState.messages}
            isLoading={chatState.isLoading}
            onSendMessage={handleSendMessage}
          />
        </div>
      </main>
    </div>
  );
};

export default HomePage;