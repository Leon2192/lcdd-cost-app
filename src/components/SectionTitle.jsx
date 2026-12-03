export default function SectionTitle({ icon: Icon, id, children }) {
  return (
    <div className="section-heading">
      <span className="section-icon" aria-hidden="true"><Icon size={18} strokeWidth={1.8} /></span>
      <h2 id={id}>{children}</h2>
    </div>
  )
}
