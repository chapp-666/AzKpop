import { Outlet } from "react-router-dom";
import { useEffect } from "react";
import { Header } from "./Header";
import { PlayerBar } from "@/components/player/PlayerBar";
import { useUserStore } from "@/stores";

export function Layout() {
  const { authChecked, checkAuth } = useUserStore();

  useEffect(() => {
    if (!authChecked) {
      checkAuth();
    }
  }, [authChecked, checkAuth]);

  return (
    <div className="min-h-screen bg-surface-50">
      <Header />
      <div className="pt-16 pb-24">
        <main className="max-w-[1800px] mx-auto px-6">
          <Outlet />
        </main>
      </div>
      <PlayerBar />
    </div>
  );
}
