import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getUseCases } from "@/main/web";
import { DIVISION_LABELS } from "@/modules/clubs/domain/club";
import { CLUBS, findClub } from "@/modules/clubs/domain/season-clubs";
import { ClubBadge } from "@/presentation/components/ClubBadge";
import { TransferList, TransferListSkeleton } from "@/presentation/components/TransferList";
import { DIVISION_PATHS } from "@/presentation/routes";

export function generateStaticParams() {
  return CLUBS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const club = findClub(slug);
  return club ? { title: `${club.name}: contratações e saídas` } : {};
}

async function Logo({ slug, name }: { slug: string; name: string }) {
  await connection();
  const logo = await getUseCases().getClubLogo.execute(slug);
  return <ClubBadge name={name} logo={logo} size={56} />;
}

async function Transfers({ slug }: { slug: string }) {
  await connection();
  const { arrivals, departures } = await getUseCases().getClubTransfers.execute(slug);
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

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-4">
        <Suspense fallback={<ClubBadge name={club.shortName} logo={null} size={56} />}>
          <Logo slug={club.slug} name={club.shortName} />
        </Suspense>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{club.name}</h1>
          <p className="text-sm text-zinc-500">
            <Link href={DIVISION_PATHS[club.division]} className="hover:underline">
              {DIVISION_LABELS[club.division]}
            </Link>{" "}
            · {club.state}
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
