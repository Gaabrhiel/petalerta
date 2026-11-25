import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/home/Hero";
import Features from "@/components/home/Features";
import CommunityStats from "@/components/home/CommunityStats";

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <CommunityStats />
        <Features />
      </main>

      <Footer />
    </>
  );
}
