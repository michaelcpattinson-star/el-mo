import { VerticalPage } from "@/components/site/vertical-page";
import { vertical } from "@/lib/site/verticals";

export const metadata = { title: "Local businesses", description: vertical("local").lede };

export default function Page() {
  return <VerticalPage v={vertical("local")} />;
}
