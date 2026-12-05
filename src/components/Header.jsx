
import { Bell, ChevronDown } from "lucide-react";
import { useLocation } from "react-router-dom";

function Header() {
  const { pathname } = useLocation();
  const pageTitle = pathname.startsWith('/responses')
    ? 'Responses'
    : pathname.includes('/builder')
      ? 'Form builder'
      : pathname.includes('/fill')
        ? 'Form preview'
        : 'Forms';

  return (
    <header className="header">
      <div>
        <p className="header-eyebrow">CLINICO ADMIN</p>
        <h3>{pageTitle}</h3>
      </div>

      <div className="header-actions">
        <span className="icon-button notification-button" aria-hidden="true">
          <Bell size={19} />
          <span className="notification-dot" />
        </span>
        <div className="user-profile">
          <span className="user-avatar">AD</span>
          <div className="user-meta"><strong>Admin user</strong><small>Administrator</small></div>
          <ChevronDown size={16} className="user-chevron" />
        </div>
      </div>
    </header>
  );
}

export default Header;
