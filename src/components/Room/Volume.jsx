import { useState } from 'react'
import { getVolume, setVolume } from '../../audio/engine'

/** Master volume for every instrument and the backing beat. */
export default function Volume() {
  const [v, setV] = useState(() => Math.round(getVolume() * 100))

  return (
    <label className="volume">
      <span>volume</span>
      <input
        type="range"
        min="0"
        max="100"
        value={v}
        aria-valuetext={`${v}%`}
        onChange={(e) => {
          const next = +e.target.value
          setV(next)
          setVolume(next / 100)
        }}
        // Hand the keyboard back to the instrument after a drag.
        onPointerUp={(e) => e.currentTarget.blur()}
      />
      <output>{v}</output>
    </label>
  )
}
