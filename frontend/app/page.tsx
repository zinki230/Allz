"use client";

import { useState } from "react";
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
  // Mobile (maquette) : Femmes / Hommes / Enfants + sélection de catégorie.
  const [audience, setAudience] = useState<string>("Femme");
  const [activeCategory, setActiveCategory] = useState<string>("");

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

        {/* Mobile uniquement (≤720px, masqué en CSS sur desktop) : recherche,
            onglets Femme/Homme/Enfant et bannière promo — deuxième partie de
            l'accueil, juste sous les logos de marques. */}
        <div className="home-mobile-head">
          <form className="home-mobile-search" role="search" action="/boutique" method="get">
            <label className="visually-hidden" htmlFor="home-mobile-search-input">
              {t("header.searchLabel")}
            </label>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={20} height={20} aria-hidden="true">
              <circle cx={11} cy={11} r={7} />
              <path d="m16.5 16.5 4 4" strokeLinecap="round" />
            </svg>
            <input id="home-mobile-search-input" name="q" type="search" placeholder={t("header.searchPlaceholder")} />
          </form>
          <div className="home-mobile-tabs" role="tablist" aria-label={t("home.categoriesTitle")}>
            {catalog.productCategories.map((value) => (
              <Link
                key={value}
                href={`/boutique?cat=${encodeURIComponent(value)}`}
                role="tab"
                aria-selected={audience === value}
                className={`home-mobile-tab${audience === value ? " is-active" : ""}`}
                onClick={() => setAudience(value)}
              >
                {tv(value) === "Enfant" ? "Enfants" : tv(value)}
              </Link>
            ))}
          </div>
          <div className="home-mobile-promo">
            <img
              className="home-mobile-promo__img"
              src={catalog.promo.image}
              alt=""
              width={1326}
              height={437}
              loading="lazy"
            />
            <span className="home-mobile-promo__scrim" aria-hidden="true" />
            <div className="home-mobile-promo__body">
              <p className="home-mobile-promo__title">{t("home.promoMobileTitle")}</p>
              <p className="home-mobile-promo__sub">{t("home.promoMobileSub")}</p>
              <Link className="home-mobile-promo__cta" href={catalog.promo.href}>
                {t("home.buyNow")}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width={15} height={15}>
                  <path d="M5 12h13M12 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            <span className="home-mobile-promo__dots" aria-hidden="true">
              <span className="is-active" />
              <span />
            </span>
          </div>
        </div>

        <div className="wrap section home-collections">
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

        {/* Mobile uniquement : « Catégories » + « Voir tout » façon maquette,
            rangée défilante de cartes (photo + libellé), une sélectionnée. */}
        <div className="wrap section home-categories-mobile">
          <div className="section-head">
            <h2 className="section-title">{t("home.categoriesTitle")}</h2>
            <Link className="link-quiet" href="/boutique">{t("home.seeAll")}</Link>
          </div>
          <div className="home-categories-mobile__row">
            {catalog.categories.map((category) => (
              <button
                key={category.label}
                type="button"
                className={`home-category-card${activeCategory === category.label ? " is-active" : ""}`}
                aria-pressed={activeCategory === category.label}
                onClick={() => setActiveCategory(category.label)}
              >
                <span className="home-category-card__media">
                  <img src={category.src} alt="" width={630} height={158} loading="lazy" />
                </span>
                <span className="home-category-card__label">{category.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="wrap section home-popular">
          <div className="section-head">
            <h2 className="section-title section-title--mobile-trending">{t("home.popular")}</h2>
            <h2 className="section-title section-title--mobile" aria-hidden="true">{t("home.trending")}</h2>
            <Link className="link-quiet home-popular__seeall" href="/boutique">{t("home.seeAll")}</Link>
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
                compact
                href={`/produit/${product.id}`}
              />
            ))}
            <Link className="card card--more home-popular__more" href="/boutique">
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