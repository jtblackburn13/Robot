import { useEffect, useRef, useState } from 'react'
import './VideoStream.css'

function VideoStream() {
  const imgRef = useRef(null)
  const [streaming, setStreaming] = useState(true)
  // Bust cache so reconnecting actually opens a fresh stream
  const [cacheKey, setCacheKey] = useState(() => Date.now())

  useEffect(() => {
    const img = imgRef.current
    if (!img) return
    return () => {
      // Force the browser to close the multipart connection on unmount
      img.src = ''
    }
  }, [])

  const handleError = () => {
    setStreaming(false)
  }

  const handleReconnect = () => {
    setStreaming(true)
    setCacheKey(Date.now())
  }

  return (
    <div className="video-stream">
      {streaming ? (
        <img
          ref={imgRef}
          src={`/api/stream?t=${cacheKey}`}
          alt="Robot camera feed"
          onError={handleError}
        />
      ) : (
        <div className="video-stream-fallback">
          <p>📷 Stream unavailable</p>
          <button onClick={handleReconnect}>Reconnect</button>
        </div>
      )}
    </div>
  )
}

export default VideoStream
