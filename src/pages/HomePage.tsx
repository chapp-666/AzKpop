import { AnnouncementBanner, TodayRecommend, ArtistZones } from "@/components/home";

export function HomePage() {
  return (
    <div className="p-6">
      <AnnouncementBanner />
      <TodayRecommend />
      <ArtistZones />
    </div>
  );
}
