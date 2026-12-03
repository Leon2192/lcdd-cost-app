import { useState } from 'react'

export default function Brand() {
  const [missingLogo, setMissingLogo] = useState(false)
  if (missingLogo) return <span className="brand-fallback">La Casa del Detalle</span>
  return <img
    className="brand"
    src={`${import.meta.env.BASE_URL}brand/lcdd-logo.webp`}
    alt="La Casa del Detalle"
    width="104"
    height="52"
    onError={() => setMissingLogo(true)}
  />
}
