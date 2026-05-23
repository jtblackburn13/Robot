import { useRef, useState } from 'react'
import './Joystick.css'

const SEND_INTERVAL_MS = 50  // 20 Hz

function Joystick({ onMove, onStop, size = 260 }) {
  const padRef = useRef(null)
  const activePointerRef = useRef(null)
  const lastSendRef = useRef(0)
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 })
  const [active, setActive] = useState(false)

  const knobSize = size * 0.32
  const maxOffset = (size - knobSize) / 2

  const computeOffset = (e) => {
    const rect = padRef.current.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    let dx = e.clientX - cx
    let dy = e.clientY - cy
    const dist = Math.hypot(dx, dy)
    if (dist > maxOffset) {
      const s = maxOffset / dist
      dx *= s
      dy *= s
    }
    return { x: dx, y: dy }
  }

  const emitMove = (dx, dy, force = false) => {
    const now = performance.now()
    if (!force && now - lastSendRef.current < SEND_INTERVAL_MS) return
    lastSendRef.current = now
    onMove(dx / maxOffset, -dy / maxOffset)  // flip Y so up = positive
  }

  const handlePointerDown = (e) => {
    if (activePointerRef.current !== null) return
    activePointerRef.current = e.pointerId
    padRef.current.setPointerCapture(e.pointerId)
    setActive(true)
    const pos = computeOffset(e)
    setKnobOffset(pos)
    emitMove(pos.x, pos.y, true)
  }

  const handlePointerMove = (e) => {
    if (e.pointerId !== activePointerRef.current) return
    const pos = computeOffset(e)
    setKnobOffset(pos)
    emitMove(pos.x, pos.y)
  }

  const handlePointerEnd = (e) => {
    if (e.pointerId !== activePointerRef.current) return
    activePointerRef.current = null
    setActive(false)
    setKnobOffset({ x: 0, y: 0 })
    onStop()
  }

  return (
    <div className="joystick-wrapper">
      <div
        ref={padRef}
        className={`joystick-pad ${active ? 'active' : ''}`}
        style={{ width: size, height: size }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div className="joystick-crosshair" />
        <div
          className="joystick-knob"
          style={{
            width: knobSize,
            height: knobSize,
            transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
          }}
        />
      </div>
      <p className="joystick-hint">Drag to drive · release to stop</p>
    </div>
  )
}

export default Joystick
