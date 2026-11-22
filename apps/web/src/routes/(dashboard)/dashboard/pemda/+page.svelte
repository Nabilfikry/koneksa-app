<script lang="ts">
	import {
		Card,
		CardHeader,
		CardTitle,
		CardDescription,
		CardContent
	} from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import * as Table from '$lib/components/ui/table';
	import { toast } from 'svelte-sonner';

	const verificationQueue = [
		{
			id: 'VER-101',
			business: 'Kopi Puntang Jaya',
			owner: 'Ahmad Subagja',
			sector: 'Kuliner',
			nib: '9120003412',
			date: '22 Nov 2026'
		},
		{
			id: 'VER-102',
			business: 'Batik Citarum Lestari',
			owner: 'Siti Rahmawati',
			sector: 'Kriya & Fashion',
			nib: '9120004523',
			date: '21 Nov 2026'
		}
	];
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground">Dashboard Pemerintah Daerah</h1>
			<p class="mt-1 text-xs text-muted-foreground">
				Dinas Koperasi dan UKM Kota Bandung · Monitoring Ekosistem & Verifikasi
			</p>
		</div>
		<Button
			size="sm"
			class="bg-emerald-600 text-white hover:bg-emerald-700"
			onclick={() => toast.success('Ekspor rekapitulasi data diproses')}
		>
			Ekspor Rekap CSV
		</Button>
	</div>

	<!-- Stats Row -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Total UMKM Terdata</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">1.428</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-emerald-600">
				842 telah terverifikasi
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Antrean Verifikasi</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">19 Berkas</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-amber-600">
				Menunggu peninjauan
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Program Pelatihan Aktif</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">5 Kegiatan</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-medium text-muted-foreground">
				Total kuota 250 peserta
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Fasilitasi Mediasi</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">0 Masalah</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-emerald-600">
				Seluruh kerja sama kondusif
			</span>
		</Card>
	</div>

	<!-- Verification Queue Table -->
	<Card class="border-hairline rounded-2xl border bg-card">
		<CardHeader>
			<CardTitle class="text-base font-bold">Antrean Verifikasi Administratif UMKM</CardTitle>
			<CardDescription class="text-xs">
				Daftar pengajuan verifikasi NIB dan profil usaha yang memerlukan validasi petugas
			</CardDescription>
		</CardHeader>
		<CardContent>
			<Table.Root>
				<Table.TableHeader>
					<Table.TableRow>
						<Table.TableHead class="text-xs">ID Pengajuan</Table.TableHead>
						<Table.TableHead class="text-xs">Nama Usaha</Table.TableHead>
						<Table.TableHead class="text-xs">Pemilik</Table.TableHead>
						<Table.TableHead class="text-xs">Sektor</Table.TableHead>
						<Table.TableHead class="text-xs">NIB</Table.TableHead>
						<Table.TableHead class="text-xs">Tanggal</Table.TableHead>
						<Table.TableHead class="text-right text-xs">Aksi</Table.TableHead>
					</Table.TableRow>
				</Table.TableHeader>
				<Table.TableBody>
					{#each verificationQueue as item}
						<Table.TableRow>
							<Table.TableCell class="font-mono text-xs">{item.id}</Table.TableCell>
							<Table.TableCell class="text-xs font-medium">{item.business}</Table.TableCell>
							<Table.TableCell class="text-xs">{item.owner}</Table.TableCell>
							<Table.TableCell class="text-xs">{item.sector}</Table.TableCell>
							<Table.TableCell class="font-mono text-xs">{item.nib}</Table.TableCell>
							<Table.TableCell class="text-xs text-muted-foreground">{item.date}</Table.TableCell>
							<Table.TableCell class="text-right text-xs">
								<Button
									size="sm"
									variant="outline"
									class="h-7 text-xs"
									onclick={() => toast.info(`Meninjau berkas ${item.business}`)}
								>
									Tinjau
								</Button>
							</Table.TableCell>
						</Table.TableRow>
					{/each}
				</Table.TableBody>
			</Table.Root>
		</CardContent>
	</Card>
</div>
