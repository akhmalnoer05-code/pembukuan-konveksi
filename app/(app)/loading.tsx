export default function Memuat() {
  return (
    <div aria-busy="true" aria-label="Memuat" className="animate-pulse">
      <div className="mb-2 h-8 w-48 rounded-md bg-panel" />
      <div className="mb-6 h-4 w-72 rounded bg-panel" />
      <div className="mb-5 h-24 rounded-[14px] bg-panel" />
      <div className="h-64 rounded-[14px] bg-panel" />
    </div>
  )
}
