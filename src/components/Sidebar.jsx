
import { Link, NavLink } from "react-router-dom";
import {
  ClipboardList,
  FileText,
  ClipboardCheck,
  Settings2,
} from "lucide-react";

function Sidebar() {
  return (
    <aside className="sidebar">
      <Link className="sidebar-brand" to="/forms" aria-label="Dynamic Forms home">
        <ClipboardList size={25} />
        <h2>Dynamic Forms</h2>
      </Link>

      <div className="sidebar-menu">
        <p className="menu-label">MAIN MENU</p>

        <NavLink to="/forms" className="menu-item">
          <FileText size={19} />
          <span>Forms</span>
        </NavLink>

        <NavLink to="/responses" className="menu-item">
          <ClipboardCheck size={19} />
          <span>Responses</span>
        </NavLink>
      </div>
      <div className="sidebar-footer">
        <Settings2 size={17} />
        <span>Admin workspace</span>
      </div>
    </aside>
  );
}

export default Sidebar;
