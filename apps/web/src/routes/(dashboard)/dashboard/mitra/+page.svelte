<script lang="ts">
	import {
		Card,
		CardHeader,
		CardTitle,
		CardDescription,
		CardContent
	} from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { toast } from 'svelte-sonner';

	const partnersDemo = [
		{
			name: 'PT Telkom Digital Solusindo',
			sector: 'Teknologi Informasi',
			focus: 'POS & Digital payment',
			status: 'Aktif'
		},
		{
			name: 'Bank BJB Cabang Bandung',
			sector: 'Keuangan & Perbankan',
			focus: 'Kredit Usaha Rakyat (KUR)',
			status: 'Aktif'
		}
	];
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground">Dashboard Mitra Industri</h1>
			<p class="mt-1 text-xs text-muted-foreground">
				Eksplorasi UMKM binaan, pengelolaan solusi digital, dan monitoring kemitraan
			</p>
		</div>
		<Button
			size="sm"
			class="bg-cyan-600 text-white hover:bg-cyan-700"
			onclick={() => toast.success('Ajuan kemitraan baru dibuka')}
		>
			+ Buat Tawaran Kerja Sama
		</Button>
	</div>

	<!-- Stats Row -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Kemitraan Berjalan</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">8 UMKM</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-cyan-600">
				Tersebar di 5 kecamatan
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Solusi Digital Aktif</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">3 Program</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-medium text-muted-foreground">
				ERP Lite, POS Kasir, QRIS
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Proposal Masuk</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">4 Menunggu</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-amber-600">
				Perlu peninjauan
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Tingkat Retensi Mitra</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">94,2%</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-emerald-600">
				Evaluasi memuaskan
			</span>
		</Card>
	</div>

	<!-- Content Cards -->
	<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
		<Card class="border-hairline rounded-2xl border bg-card">
			<CardHeader>
				<CardTitle class="text-base font-bold">Fokus Dukungan & Program Industri</CardTitle>
				<CardDescription class="text-xs">
					Program pendampingan yang saat ini ditawarkan kepada UMKM
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-3">
				{#each partnersDemo as item}
					<div class="flex items-center justify-between rounded-xl border border-border p-4">
						<div>
							<h4 class="text-xs font-bold text-foreground">{item.name}</h4>
							<p class="mt-0.5 text-[11px] text-muted-foreground">{item.sector} · {item.focus}</p>
						</div>
						<Badge variant="outline" class="border-cyan-200 bg-cyan-50 text-xs text-cyan-700">
							{item.status}
						</Badge>
					</div>
				{/each}
			</CardContent>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card">
			<CardHeader>
				<CardTitle class="text-base font-bold">Peluang Kolaborasi Terbaru</CardTitle>
				<CardDescription class="text-xs">
					UMKM yang mempublikasikan kebutuhan kemitraan rantai pasok
				</CardDescription>
			</CardHeader>
			<CardContent>
				<div class="rounded-xl border border-dashed border-border p-8 text-center">
					<p class="text-xs font-semibold text-foreground">Direktori UMKM Terbuka</p>
					<p class="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
						Gunakan filter sektor dan legalitas terverifikasi untuk memilih calon mitra kolaborasi.
					</p>
				</div>
			</CardContent>
		</Card>
	</div>
</div>
