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
	import { Skeleton } from '$lib/components/ui/skeleton';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import { toast } from 'svelte-sonner';

	let showDialog = $state(false);
	let simulatedLoading = $state(false);

	function triggerToast() {
		toast.success('Aksi berhasil dijalankan!', {
			description: 'Komponen toast Sonner terintegrasi dengan baik pada layout dashboard.'
		});
	}

	function toggleLoading() {
		simulatedLoading = true;
		setTimeout(() => {
			simulatedLoading = false;
			toast.info('Data selesai dimuat.');
		}, 800);
	}

	const demoProducts = [
		{
			id: 'PRD-01',
			name: 'Kopi Arabika Puntang',
			stock: 45,
			price: 'Rp 65.000',
			status: 'Tersedia'
		},
		{
			id: 'PRD-02',
			name: 'Keripik Tempe Renyah',
			stock: 12,
			price: 'Rp 18.000',
			status: 'Menipis'
		},
		{
			id: 'PRD-03',
			name: 'Kain Batik Tulis Motif Mega Mendung',
			stock: 5,
			price: 'Rp 450.000',
			status: 'Tersedia'
		}
	];
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<!-- Page Header -->
	<div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground">Dashboard Pelaku UMKM</h1>
			<p class="mt-1 text-xs text-muted-foreground">
				Ringkasan operasional bisnis, stok persediaan, dan peluang kolaborasi
			</p>
		</div>
		<div class="flex items-center gap-2">
			<Button variant="outline" size="sm" onclick={toggleLoading}>Uji Loading State</Button>
			<Button size="sm" class="bg-indigo-600 text-white hover:bg-indigo-700" onclick={triggerToast}>
				Uji Toast
			</Button>
		</div>
	</div>

	<!-- Bento Stats / KPI Row -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
		{#if simulatedLoading}
			{#each [1, 2, 3, 4] as _idx}
				<Card class="border-hairline rounded-2xl border bg-card p-5">
					<Skeleton class="mb-3 h-4 w-24" />
					<Skeleton class="mb-2 h-8 w-32" />
					<Skeleton class="h-3 w-40" />
				</Card>
			{/each}
		{:else}
			<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
				<p class="text-xs font-medium text-muted-foreground">Total Penjualan Bulan Ini</p>
				<h3 class="mt-1 text-2xl font-bold text-foreground">Rp 14.850.000</h3>
				<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-emerald-600">
					↑ 12,4% vs bulan lalu
				</span>
			</Card>

			<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
				<p class="text-xs font-medium text-muted-foreground">Total Transaksi Kasir</p>
				<h3 class="mt-1 text-2xl font-bold text-foreground">184</h3>
				<span class="mt-2 inline-flex items-center text-[11px] font-medium text-muted-foreground">
					Rata-rata Rp 80.700/tx
				</span>
			</Card>

			<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
				<p class="text-xs font-medium text-muted-foreground">Produk Aktif</p>
				<h3 class="mt-1 text-2xl font-bold text-foreground">18 SKU</h3>
				<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-amber-600">
					2 stok hampir habis
				</span>
			</Card>

			<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
				<p class="text-xs font-medium text-muted-foreground">Tawaran Kemitraan</p>
				<h3 class="mt-1 text-2xl font-bold text-foreground">3 Aktif</h3>
				<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-indigo-600">
					1 menunggu konfirmasi
				</span>
			</Card>
		{/if}
	</div>

	<!-- Demo Table & Feedback Showcase -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
		<Card class="border-hairline rounded-2xl border bg-card lg:col-span-2">
			<CardHeader>
				<CardTitle class="text-base font-bold">Katalog Produk & Stok Ringkas</CardTitle>
				<CardDescription class="text-xs">
					Daftar produk operasional UMKM dengan kontrol stok cepat
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Table.Root>
					<Table.TableHeader>
						<Table.TableRow>
							<Table.TableHead class="text-xs">ID</Table.TableHead>
							<Table.TableHead class="text-xs">Nama Produk</Table.TableHead>
							<Table.TableHead class="text-xs">Harga</Table.TableHead>
							<Table.TableHead class="text-xs">Stok</Table.TableHead>
							<Table.TableHead class="text-xs">Status</Table.TableHead>
						</Table.TableRow>
					</Table.TableHeader>
					<Table.TableBody>
						{#each demoProducts as item}
							<Table.TableRow>
								<Table.TableCell class="font-mono text-xs">{item.id}</Table.TableCell>
								<Table.TableCell class="text-xs font-medium">{item.name}</Table.TableCell>
								<Table.TableCell class="text-xs">{item.price}</Table.TableCell>
								<Table.TableCell class="text-xs">{item.stock} pcs</Table.TableCell>
								<Table.TableCell class="text-xs">
									<Badge
										variant="outline"
										class={item.status === 'Tersedia'
											? 'border-emerald-200 bg-emerald-50 text-emerald-700'
											: 'border-amber-200 bg-amber-50 text-amber-700'}
									>
										{item.status}
									</Badge>
								</Table.TableCell>
							</Table.TableRow>
						{/each}
					</Table.TableBody>
				</Table.Root>
			</CardContent>
		</Card>

		<!-- Confirmation Dialog & Empty State Showcase -->
		<Card class="border-hairline flex flex-col justify-between rounded-2xl border bg-card">
			<CardHeader>
				<CardTitle class="text-base font-bold">Verifikasi & Konfirmasi</CardTitle>
				<CardDescription class="text-xs">
					Komponen dialog modal interaktif shadcn-svelte
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-4">
				<div class="rounded-xl border border-dashed border-border p-4 text-center">
					<p class="text-xs text-muted-foreground">Contoh Empty State:</p>
					<p class="mt-1 text-xs font-medium text-foreground">Belum ada pengajuan mediasi aktif</p>
				</div>

				<Dialog.Root bind:open={showDialog}>
					<Dialog.Trigger>
						{#snippet child({ props })}
							<Button variant="outline" class="w-full text-xs" {...props}>
								Buka Dialog Konfirmasi
							</Button>
						{/snippet}
					</Dialog.Trigger>
					<Dialog.Content class="sm:max-w-[425px]">
						<Dialog.Header>
							<Dialog.Title>Konfirmasi Tindakan</Dialog.Title>
							<Dialog.Description class="text-xs">
								Apakah Anda yakin ingin memproses aksi ini? Dialog ini adalah bagian dari fondasi UI
								KONEKSA.
							</Dialog.Description>
						</Dialog.Header>
						<Dialog.Footer class="gap-2 sm:gap-0">
							<Button variant="outline" onclick={() => (showDialog = false)}>Batal</Button>
							<Button
								class="bg-indigo-600 text-white"
								onclick={() => {
									showDialog = false;
									toast.success('Aksi dikonfirmasi!');
								}}
							>
								Lanjutkan
							</Button>
						</Dialog.Footer>
					</Dialog.Content>
				</Dialog.Root>
			</CardContent>
		</Card>
	</div>
</div>
