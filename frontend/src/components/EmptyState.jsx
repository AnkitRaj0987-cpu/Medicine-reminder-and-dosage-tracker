function EmptyState({ icon, title, description, action }) {
  return (
    <div className="mr-card empty-state">
      {icon ? <div className="empty-icon">{icon}</div> : null}
      <h2 className="section-title mb-2">{title}</h2>
      <p className="body-text mb-0">{description}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  )
}

export default EmptyState
