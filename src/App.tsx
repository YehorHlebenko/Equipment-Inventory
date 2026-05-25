import { DevicePanel } from "./components/DevicePanel";
import { FloorEditor } from "./components/FloorEditor";
import { SearchBar } from "./components/SearchBar";
import { Sidebar } from "./components/Sidebar";
import { UserCard } from "./components/UserCard";
import { selectActiveFloor, useStore } from "./store";

function App() {
  const floor = useStore(selectActiveFloor);
  const openedUserId = useStore((s) => s.openedUserId);
  const setOpenedUserId = useStore((s) => s.setOpenedUserId);

  return (
    <div className="flex h-full w-full bg-[#0f1115] text-[#e7e9ee]">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-12 border-b border-[#23262e] flex items-center gap-4 px-4">
          <h1 className="text-base font-medium shrink-0">
            Tech Tracker
            <span className="text-[#5a606b]"> · {floor?.name ?? "—"}</span>
          </h1>
          <div className="flex-1 max-w-md">
            <SearchBar />
          </div>
        </header>
        <div className="flex-1 overflow-hidden">
          <FloorEditor />
        </div>
      </main>
      <DevicePanel />
      {openedUserId && (
        <UserCard
          userId={openedUserId}
          onClose={() => setOpenedUserId(null)}
        />
      )}
    </div>
  );
}

export default App;
