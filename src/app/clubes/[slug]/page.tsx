import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CLUBS, DIVISIONS, findClub } from "@/config/clubs";
import { ClubBadge } from "@/components/ClubBadge";
import { TransferList, TransferListSkeleton } from "@/components/TransferList";
import { getClubLogo, getClubTransfers } from "@/lib/queries";

export function generateStaticParams() {
  return CLUBS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const club = findClub(slug);
  return club ? { title: `${club.name}: contratações e saídas` } : {};
}

async function Logo({ slug, name }: { slug: string; name: string }) {
  const logo = await getClubLogo(slug);
  return <ClubBadge name={name} logo={logo} size={56} />;
}

async function Transfers({ slug }: { slug: string }) {
  const { arrivals, departures } = await getClubTransfers(slug);
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h2 className="mb-3 text-xl font-semibold">
          Chegadas <span className="text-base font-normal text-zinc-500">({arrivals.length})</span>
        </h2>
        <TransferList rows={arrivals} empty="Nenhuma chegada registrada." />
      </section>
      <section>
        <h2 className="mb-3 text-xl font-semibold">
          Saídas <span className="text-base font-normal text-zinc-500">({departures.length})</span>
        </h2>
        <TransferList rows={departures} empty="Nenhuma saída registrada." />
      </section>
    </div>
  );
}

async function ClubContent({ params }: { params: PageProps<"/clubes/[slug]">["params"] }) {
  const { slug } = await params;
  const club = findClub(slug);
  if (!club) notFound();
  const division = DIVISIONS[club.division];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-4">
        <Suspense fallback={<ClubBadge name={club.shortName} logo={null} size={56} />}>
          <Logo slug={club.slug} name={club.shortName} />
        </Suspense>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{club.name}</h1>
          <p className="text-sm text-zinc-500">
            <Link href={`/${division.slug}`} className="hover:underline">{division.label}</Link> · {club.state}
          </p>
        </div>
      </div>
      <Suspense fallback={<TransferListSkeleton />}>
        <Transfers slug={club.slug} />
      </Suspense>
    </div>
  );
}

export default function ClubPage(props: PageProps<"/clubes/[slug]">) {
  return (
    <Suspense fallback={<TransferListSkeleton />}>
      <ClubContent params={props.params} />
    </Suspense>
  );
}
