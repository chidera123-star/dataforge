import { getSignedInUserId } from "@/lib/auth";
import { Footer } from "@/components/site/Footer";
import { Suspense } from "react";
import { Header, HeaderFallback } from "@/components/site/Header";
import { HelpBubble } from "@/components/site/HelpBubble";

async function SiteHeader() {
  return <Header signedIn={Boolean(await getSignedInUserId())} />;
}

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <SiteHeader />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
      <HelpBubble />
    </>
  );
}
