import { VerticalPage } from "@/components/site/vertical-page";
import { vertical } from "@/lib/site/verticals";

export const metadata = { title: "Brands and software", description: vertical("brands").lede };

export default function Page() {
  return <VerticalPage v={vertical("brands")} />;
}
