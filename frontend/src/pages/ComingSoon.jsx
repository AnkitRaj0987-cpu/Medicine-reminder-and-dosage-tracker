import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import { IconPills } from '../components/icons'

function ComingSoon({ title, description }) {
  return (
    <EmptyState
      icon={<IconPills />}
      title={title}
      description={description}
      action={
        <Link to="/" className="btn-app btn-app-primary">
          Back to dashboard
        </Link>
      }
    />
  )
}

export default ComingSoon
