import BottomNav from "@/components/BottomNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-gray-50 pb-20">
      <div className="max-w-[480px] mx-auto">
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
