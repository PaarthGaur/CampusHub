import Sidebar from './Sidebar';
import Topbar from './Topbar';

// Props Drilling example (Level 1 -> Level 2):
// Page passes searchValue/onSearchChange/searchPlaceholder into DashboardLayout,
// which passes them down as props to Topbar.
export default function DashboardLayout({
  activePage,
  mainClassName = 'main',
  searchValue = '',
  onSearchChange,
  searchPlaceholder,
  children
}) {
  return (
    <div className="dashboard">
      <Sidebar activePage={activePage} />
      <main className={mainClassName}>
        <Topbar
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
        />
        {children}
      </main>
    </div>
  );
}

