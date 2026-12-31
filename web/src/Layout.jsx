import { Outlet } from "react-router-dom";

function Layout() {
  return (
    // Replaced dark sidebar and header with a clean, full-screen background
    <div className="flex h-screen w-full bg-bg text-fg font-sans overflow-hidden transition-colors duration-300">
      
      {/* The side navigation and top "Search Bar Placeholder" header 
          have been removed to maximize the editor space.
      */}

      <main className="flex flex-col w-full h-full overflow-hidden">
        {/* Container for the main content (Outlet) which handles the 
            Toolbar, Editor, Story Bible, and AI Sidebar.
        */}
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </main>
      
    </div>
  );
}

export default Layout;