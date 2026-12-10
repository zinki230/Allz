"use client";

import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import HeroCarousel from "@/components/HeroCarousel";
import ProductCard from "@/components/ProductCard";
import ClientEffects from "@/components/ClientEffects";
import { useLocale } from "@/components/LocaleProvider";
import { formatCfa, getCatalogSync, productSizesLabel } from "@/lib/catalog";

export default function HomePage() {
  const { locale, t, tv } = useLocale();
  const catalog = getCatalogSync();
  const popular = catalog.products.filter((product) => product.popular).slice(0, 3);

  return (
    <>
      <ClientEffects />
      <Header variant="over" active="accueil" />
      <HeroCarousel slides={catalog.heroSlides} />

      <main>
        <section className="brands-section" aria-label={t("home.brands")}>
          <div className="brands__logos">
            <div className="brands__track">
              {/* Plusieurs copies : la piste reste toujours plus large que
                  l'écran, même sur un très grand moniteur ou en dézoom. */}
              {[0, 1, 2, 3].map((group) => (
                <div className="brands__group" key={group} aria-hidden={group === 0 ? undefined : true}>
                  {catalog.brands.map((brand) => (
                    <img
                      key={`${group}-${brand.src}`}
                      src={brand.src}
                      alt={group === 0 ? brand.alt : ""}
                      width={brand.size}
                      height={brand.size}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="wrap section">
          <div className="section-head">
            <h2 className="section-title">{t("home.collections")}</h2>
            <Link className="link-quiet" href="/boutique">{t("home.seeAll")}</Link>
          </div>

          <div className="collections">
            {catalog.homeCollections.map((collection) => (
              <Link className="collection" href="/boutique" key={collection.label}>
                <img className="collection__ring" src={collection.src} alt={collection.label} width={204} height={204} loading="lazy" />
                <p className="collection__label">{collection.label}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="wrap section">
          <div className="section-head">
            <h2 className="section-title">{t("home.popular")}</h2>
          </div>

          <div className="grid-products">
            {popular.map((product) => (
              <ProductCard
                key={product.id}
                name={product.name}
                price={formatCfa(product.priceCfa)}
                meta={`${product.types.map(tv).join(" · ")}\n${t("product.sizes")} ${productSizesLabel(product)}`}
                rating={String(product.rating).replace(".", ",")}
                reviews={product.reviews}
                image={product.image}
                alt={product.alt}
                tier={product.tier}
                href={`/produit/${product.id}`}
              />
            ))}
            <Link className="card card--more" href="/boutique">
              <span className="card--more__plus" aria-hidden="true">+</span>
              <span className="card--more__label">{t("home.seeMore")}</span>
            </Link>
          </div>
        </div>

        <div className="wrap section">
          <div className="promo">
            <img className="promo__bg" src={catalog.promo.image} alt="" width={1326} height={437} loading="lazy" />
            <span className="promo__scrim" />
            <h2 className="promo__title">{catalog.promo.title[locale]}</h2>
            <p className="promo__sub">{catalog.promo.sub[locale]}</p>
            <Link className="promo__cta" href={catalog.promo.href}>
              {t("home.learnMore")}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width={24} height={24}>
                <path d="M5 12h13M12 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>

        <div className="wrap section">
          <div className="section-head">
            <h2 className="section-title">{t("home.womenCategories")}</h2>
          </div>

          <div className="categories">
            {catalog.categories.map((category) => (
              <Link className={`category${category.left ? " category--left" : ""}`} href="/boutique#femme" key={category.label}>
                <img className="category__bg" src={category.src} alt="" width={630} height={158} loading="lazy" />
                <p className="category__label">{category.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}