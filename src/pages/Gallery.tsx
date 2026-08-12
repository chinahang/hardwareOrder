import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ZoomableImage } from "@/components/ImageLib";
import { Search, Plus, ChevronLeft, ChevronRight, Package } from "lucide-react";

export default function Gallery() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const pageSize = 20;

  const { data, isLoading } = trpc.products.list.useQuery({ search: search || undefined, page, pageSize });
  const totalPages = data ? Math.ceil(data.total / pageSize) : 1;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* 顶部栏 */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight">五金产品</h1>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索品名 / 货号…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-64 pl-9"
            />
          </div>
          <Button asChild>
            <Link to="/product/new"><Plus className="mr-1 h-4 w-4" />新增</Link>
          </Button>
        </div>
      </div>

      {/* 内容 */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {data.items.map((p) => (
              <button
                key={p.id}
                onClick={() => navigate(`/product/${p.id}`)}
                className="gallery-card dark-card group cursor-pointer overflow-hidden text-left transition-shadow hover:shadow-[0_8px_40px_rgba(0,0,0,0.6)]"
              >
                <div className="aspect-square overflow-hidden bg-secondary">
                  {p.images?.[0] ? (
                    <ZoomableImage
                      src={`/images/${p.images[0].filename}`}
                      title={p.name}
                      className="h-full w-full"
                      imgClassName="gallery-img h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <Package className="h-12 w-12" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{p.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{p.sku}</p>
                      {p.spec && <p className="mt-0.5 truncate text-xs text-muted-foreground">{p.spec}</p>}
                      {p.shelfLocation && <p className="mt-0.5 truncate text-xs text-muted-foreground">{p.shelfLocation}</p>}
                    </div>
                    <p className="shrink-0 text-sm font-extrabold text-primary">¥{p.retailPrice.toFixed(2)}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground">{page} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
          <Package className="mb-4 h-16 w-16" />
          <p className="text-lg font-bold">暂无产品</p>
          <p className="mt-1 text-sm">点击右上角「新增」添加第一个产品</p>
        </div>
      )}
    </div>
  );
}
