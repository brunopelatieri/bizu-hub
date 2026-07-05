import { AboutSection } from "@/components/landing/about-section";
import { AudienceSection } from "@/components/landing/audience-section";
import { BlogCategoryGridSection } from "@/components/blog/blog-category-grid-section";
import { CtaSection } from "@/components/landing/cta-section";
import { FaqSection } from "@/components/landing/faq-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { StackSection } from "@/components/landing/stack-section";
import type { BlogPostsPage } from "@/lib/content/types";

type HomePageProps = {
  blogSection: {
    categorySlug: string;
    initialPage: BlogPostsPage;
  };
};

export function HomePage({ blogSection }: HomePageProps) {
  return (
    <>
      <HeroSection />
      <AboutSection />
      <FeaturesSection />
      <HowItWorksSection />
      <StackSection />
      <AudienceSection />
      <BlogCategoryGridSection
        categorySlug={blogSection.categorySlug}
        initialPage={blogSection.initialPage}
        variant="landing"
        eyebrow="Blog"
        title="Insights sobre IA & automação"
        viewAllHref="/blog"
      />
      <FaqSection />
      <CtaSection />
    </>
  );
}
