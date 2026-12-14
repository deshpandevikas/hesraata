import './styles.css'
import { settings } from './settings'
import { renderPublicPage } from './public/page'
import { renderAdminPage } from './admin/page'

const app = document.getElementById('app')!
const path = window.location.pathname.replace(/\/+$/, '')
const adminPath = settings.adminPath.replace(/\/+$/, '')

if (adminPath && path === adminPath) {
  renderAdminPage(app)
} else {
  renderPublicPage(app)
}
