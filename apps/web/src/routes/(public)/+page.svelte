<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardHeader,
		CardTitle,
		CardDescription,
		CardContent
	} from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { api } from '$lib/api';

	let apiStatus = $state<{
		loading: boolean;
		status?: string;
		version?: string;
		error?: string;
	}>({ loading: true });

	onMount(async () => {
		try {
			const { data, error } = await api.api.health.get();
			if (error) {
				apiStatus = { loading: false, error: 'API offline / belum terhubung' };
			} else {
				apiStatus = {
					loading: false,
					status: data.status,
					version: data.version
				};
			}
		} catch {
			apiStatus = { loading: false, error: 'Koneksi backend gagal' };
		}
	});

	const roles = [
		{
			title: 'Pelaku UMKM',
			role: 'umkm',
			desc: 'Kelola katalog produk, catat transaksi kasir atomik, dan perluas jangkauan ke mitra korporasi.',
			href: '/dashboard/umkm',
			badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200'
		},
		{
			title: 'Mitra Industri',
			role: 'mitra',
			desc: 'Temukan UMKM potensial, tawarkan solusi digital, dan bangun kemitraan strategis yang terukur.',
			href: '/dashboard/mitra',
			badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200'
		},
		{
			title: 'Pemerintah Daerah',
			role: 'pemda',
			desc: 'Fasilitasi program pemberdayaan, verifikasi administratif UMKM, dan pantau dampak ekonomi daerah.',
			href: '/dashboard/pemda',
			badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200'
		},
		{
			title: 'Superadmin',
			role: 'admin',
			desc: 'Pengawasan operasional platform, manajemen akun petugas, dan audit trail seluruh aktivitas penting.',
			href: '/dashboard/admin',
			badgeColor: 'bg-violet-50 text-violet-700 border-violet-200'
		}
	];
</script>

<div class="relative overflow-hidden py-16 sm:py-24">
	<div class="container mx-auto px-4 sm:px-6">
		<!-- Hero Header -->
		<div class="mx-auto max-w-3xl space-y-6 text-center">
			<div
				class="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700"
			>
				<span>Techcomfest 2027 · Fase 0 Monorepo Ready</span>
				<span class="inline-block h-1.5 w-1.5 rounded-full bg-indigo-600"></span>
				<span class="font-bold text-indigo-900">KONEKSA Platform</span>
			</div>

			<h1
				class="text-4xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white"
			>
				Koneksi & Akselerasi <span
					class="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent"
				>
					UMKM Daerah
				</span> Terintegrasi
			</h1>

			<p class="text-base leading-relaxed text-muted-foreground sm:text-lg">
				Platform kolaborasi terpadu yang mempertemukan Pelaku UMKM, Mitra Industri, dan Pemerintah
				Daerah dalam satu ekosistem digital yang transparan dan akuntabel.
			</p>

			<div class="flex flex-wrap items-center justify-center gap-4 pt-2">
				<Button
					size="lg"
					href="/register"
					class="bg-indigo-600 text-white shadow-md hover:bg-indigo-700"
				>
					Mulai Sekarang
				</Button>
				<Button size="lg" variant="outline" href="/login">Masuk ke Akun</Button>
			</div>

			<!-- Live Eden Treaty API Connection Status -->
			<div class="pt-6">
				<div
					class="inline-flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-2 text-xs shadow-xs"
				>
					<span class="font-medium text-muted-foreground">Status Backend (Eden Treaty):</span>
					{#if apiStatus.loading}
						<span class="inline-flex items-center gap-1.5 font-medium text-amber-600">
							<span class="h-2 w-2 animate-pulse rounded-full bg-amber-500"></span>
							Menghubungkan...
						</span>
					{:else if apiStatus.status === 'ok'}
						<span class="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
							<span class="h-2 w-2 rounded-full bg-emerald-500"></span>
							Online (v{apiStatus.version})
						</span>
					{:else}
						<span class="inline-flex items-center gap-1.5 font-medium text-rose-600">
							<span class="h-2 w-2 rounded-full bg-rose-500"></span>
							{apiStatus.error}
						</span>
					{/if}
				</div>
			</div>
		</div>

		<!-- Roles Section -->
		<div id="ekosistem" class="mt-20">
			<div class="mb-10 text-center">
				<h2 class="text-2xl font-bold text-foreground sm:text-3xl">
					Empat Peran dalam Satu Ekosistem
				</h2>
				<p class="mt-2 text-sm text-muted-foreground">
					Akses dashboard terpadu yang dirancang sesuai kebutuhan setiap peran pengguna
				</p>
			</div>

			<div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
				{#each roles as item}
					<Card
						class="border-hairline flex flex-col justify-between rounded-2xl border transition-all hover:-translate-y-1 hover:shadow-md"
					>
						<CardHeader class="pb-3">
							<div class="mb-2 flex items-center justify-between gap-2">
								<Badge variant="outline" class="{item.badgeColor} text-xs font-semibold">
									{item.role.toUpperCase()}
								</Badge>
							</div>
							<CardTitle class="text-lg">{item.title}</CardTitle>
							<CardDescription class="mt-2 text-xs leading-relaxed text-muted-foreground">
								{item.desc}
							</CardDescription>
						</CardHeader>
						<CardContent class="pt-0">
							<Button variant="outline" size="sm" class="mt-4 w-full" href={item.href}>
								Buka Dashboard
							</Button>
						</CardContent>
					</Card>
				{/each}
			</div>
		</div>

		<!-- Bento Highlights -->
		<div id="fitur" class="mt-20">
			<div class="mb-10 text-center">
				<h2 class="text-2xl font-bold text-foreground sm:text-3xl">
					Prinsip Desain & Fondasi Sistem
				</h2>
				<p class="mt-2 text-sm text-muted-foreground">
					Dibangun di atas fondasi modern monorepo Bun, SvelteKit, dan Elysia.js
				</p>
			</div>

			<div class="grid grid-cols-1 gap-6 md:grid-cols-3">
				<Card
					class="border-hairline rounded-2xl border bg-gradient-to-br from-indigo-50/40 to-white p-6 dark:from-slate-900 dark:to-slate-950"
				>
					<div class="mb-2 text-sm font-bold text-indigo-600">01 · Modern Monorepo</div>
					<h3 class="mb-2 text-lg font-bold">Bun Workspaces & Fast DX</h3>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Eksekusi satu perintah <code>bun run dev</code> untuk menjalankan frontend dan backend secara
						bersamaan dengan lockfile terpadu.
					</p>
				</Card>

				<Card
					class="border-hairline rounded-2xl border bg-gradient-to-br from-cyan-50/40 to-white p-6 dark:from-slate-900 dark:to-slate-950"
				>
					<div class="mb-2 text-sm font-bold text-cyan-600">02 · End-to-End Type Safety</div>
					<h3 class="mb-2 text-lg font-bold">Eden Treaty Integration</h3>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Tipe API Elysia dibagikan secara native ke frontend SvelteKit tanpa runtime overhead
						atau duplikasi DTO manual.
					</p>
				</Card>

				<Card
					class="border-hairline rounded-2xl border bg-gradient-to-br from-emerald-50/40 to-white p-6 dark:from-slate-900 dark:to-slate-950"
				>
					<div class="mb-2 text-sm font-bold text-emerald-600">03 · Server-side Security</div>
					<h3 class="mb-2 text-lg font-bold">Better Auth & RBAC</h3>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Otorisasi berbasis peran (RBAC) dan kepemilikan resource ditegakkan di backend Elysia
						untuk menjamin integritas data.
					</p>
				</Card>
			</div>
		</div>
	</div>
</div>
