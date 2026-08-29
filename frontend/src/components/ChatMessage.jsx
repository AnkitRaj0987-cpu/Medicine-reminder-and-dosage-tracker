import { IconBot } from './icons'

/**
 * ChatMessage
 * Props:
 *   message — { id, role: 'user'|'assistant', text, timestamp }
 */
function ChatMessage({ message }) {
  const isUser = message.role === 'user'

  const timeLabel = message.timestamp.toLocaleTimeString('en-IN', {
    hour:   '2-digit',
    minute: '2-digit',
  })

  return (
    <div className={`chat-msg chat-msg--${message.role}`} aria-label={`${isUser ? 'You' : 'Medora Assistant'}: ${message.text}`}>
      {!isUser && (
        <span className="chat-avatar chat-avatar--assistant" aria-hidden="true">
          <IconBot />
        </span>
      )}

      <div className="chat-bubble-wrap">
        <div className="chat-bubble">
          <p className="chat-text">{message.text}</p>
        </div>
        <span className="chat-time" aria-hidden="true">{timeLabel}</span>
      </div>

      {isUser && (
        <span className="chat-avatar chat-avatar--user" aria-hidden="true">
          You
        </span>
      )}
    </div>
  )
}

export default ChatMessage
