import { VerticalPage } from "@/components/site/vertical-page";
import { vertical } from "@/lib/site/verticals";

export const metadata = { title: "Professional services", description: vertical("professional-services").lede };

export default function Page() {
  return <VerticalPage v={vertical("professional-services")} />;
}
