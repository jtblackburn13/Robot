import { useRef } from 'react'
import Joystick from './components/Joystick'
import VideoStream from './components/VideoStream'
import './App.css'

const API_BASE = '/api'

function App() {
  const inFlightRef = useRef(false)

  const sendTank = async (normX, normY) => {
    let left = normY + normX
    let right = normY - normX
    const mag = Math.max(Math.abs(left), Math.abs(right))
    if (mag > 1) {
      left /= mag
      right /= mag
    }
    const leftPwm = Math.round(left * 255)
    const rightPwm = Math.round(right * 255)

    if (inFlightRef.current) return
    inFlightRef.current = true
    try {
      await fetch(
        `${API_BASE}/motor/tank?left=${leftPwm}&right=${rightPwm}`,
        { method: 'POST' }
      )
    } catch (err) {
      console.error('Tank command failed:', err)
    } finally {
      inFlightRef.current = false
    }
  }

  const sendStop = async () => {
    try {
      await fetch(`${API_BASE}/motor/stop`, { method: 'POST' })
    } catch (err) {
      console.error('Stop command failed:', err)
    }
  }

  return (
    <div className="app-container">
      <VideoStream />
      <div className="joystick-overlay">
        <Joystick onMove={sendTank} onStop={sendStop} size={130} />
      </div>
    </div>
  )
}

export default App
