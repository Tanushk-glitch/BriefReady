/**
 * Full-viewport fixed animated ambient mesh gradient + ultra-fine film grain.
 * Uses GPU-accelerated transform/opacity only and respects prefers-reduced-motion.
 */
export default function AmbientMeshBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#1A0C12]"
    >
      {/* Blob 1: Dark Rust / Shadow Glow */}
      <div
        className="br-mesh-blob-1 absolute -top-[20%] -left-[15%] h-[68vw] w-[68vw] max-h-[820px] max-w-[820px] rounded-full opacity-80"
        style={{
          background:
            'radial-gradient(circle at center, rgba(109, 38, 31, 0.72) 0%, rgba(109, 38, 31, 0.22) 45%, transparent 72%)',
        }}
      />

      {/* Blob 2: Primary Accent Orange + Warm Peach Orb */}
      <div
        className="br-mesh-blob-2 absolute -top-[10%] -right-[12%] h-[58vw] w-[58vw] max-h-[700px] max-w-[700px] rounded-full opacity-75"
        style={{
          background:
            'radial-gradient(circle at center, rgba(255, 155, 119, 0.34) 0%, rgba(241, 90, 58, 0.28) 38%, rgba(109, 38, 31, 0.12) 60%, transparent 75%)',
        }}
      />

      {/* Blob 3: Warm Cream / Peach Bottom Light-Leak */}
      <div
        className="br-mesh-blob-3 absolute -bottom-[22%] left-[22%] h-[62vw] w-[62vw] max-h-[740px] max-w-[740px] rounded-full opacity-70"
        style={{
          background:
            'radial-gradient(circle at center, rgba(255, 226, 210, 0.16) 0%, rgba(255, 155, 119, 0.18) 36%, rgba(241, 90, 58, 0.10) 58%, transparent 75%)',
        }}
      />

      {/* Ultra-fine film grain / noise overlay to prevent color banding */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.03] mix-blend-overlay"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="br-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#br-film-grain)" />
      </svg>
    </div>
  )
}
