import Image from 'next/image';

const LOGOS = [1, 2, 3, 4, 5, 6, 7];

export default function PartnerLogos() {
  return (
    <section className="container-boxed py-12 text-center border-b border-secondary/20">
      {/* Decorative logo strip — not a content section, so not a heading. */}
      <p className="text-xl lg:text-2xl font-light mb-8">
        Our Corporate <span className="text-accent">Training Partners</span>
      </p>
      <div className="marquee">
        <div className="marquee-track">
          {[...LOGOS, ...LOGOS].map((n, i) => (
            <div
              key={`${n}-${i}`}
              className="relative w-36 h-12 mx-8 shrink-0 grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all"
            >
              <Image src={`/partners/${n}.png`} alt="Corporate training partner" fill className="object-contain" sizes="144px" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
