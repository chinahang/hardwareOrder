import { useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { trpc } from "@/providers/trpc";
import { fileToDataUrl, ZoomableImage } from "@/components/ImageLib";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff, Trash2, Upload, X } from "lucide-react";

const emptyForm = {
  name: "", sku: "", spec: "", availablePieces: 0, quantityPerPiece: 1,
  costPrice: 0, retailPrice: 0, wholesalePrice: 0, shelfLocation: "",
};

// 从产品数据中提取表单字段
function toForm(p: { name: string; sku: string; spec: string; availablePieces: number; quantityPerPiece: number; costPrice: number; retailPrice: number; wholesalePrice: number; shelfLocation: string }) {
  return { name: p.name, sku: p.sku, spec: p.spec, availablePieces: p.availablePieces, quantityPerPiece: p.quantityPerPiece, costPrice: p.costPrice, retailPrice: p.retailPrice, wholesalePrice: p.wholesalePrice, shelfLocation: p.shelfLocation };
}

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const utils = trpc.useUtils();

  const [createdId, setCreatedId] = useState<number | null>(null);
  const effectiveId = isNew && createdId ? String(createdId) : id;

  // 获取产品 — select 提取表单字段，避免 useEffect 同步
  const { data: product, isLoading } = trpc.products.get.useQuery(
    { id: Number(effectiveId) },
    { enabled: !!effectiveId, select: (p) => p ? ({ ...toForm(p), showCostPrice: p.showCostPrice, images: p.images }) : undefined },
  );

  // 表单状态：新增用 emptyForm，编辑从 product 初始化
  const [form, setForm] = useState(emptyForm);
  const [showCost, setShowCost] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // product 到达后一次性初始化（不用 useEffect，用条件判断）
  if (product && !initialized) {
    setForm(toForm(product));
    setShowCost(product.showCostPrice);
    setInitialized(true);
  }

  // mutations
  const createMut = trpc.products.create.useMutation({
    onSuccess: (p) => { toast.success("创建成功"); setCreatedId(p.id); },
    onError: (e) => toast.error(e.message),
  });
  const updateMut = trpc.products.update.useMutation({
    onSuccess: () => { toast.success("已保存"); navigate("/", { replace: true }); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMut = trpc.products.delete.useMutation({
    onSuccess: () => { toast.success("已删除"); navigate("/", { replace: true }); },
    onError: (e) => toast.error(e.message),
  });
  const toggleCostMut = trpc.products.toggleCostPrice.useMutation({
    onSuccess: (p) => { setShowCost(p.showCostPrice); utils.products.get.invalidate({ id: Number(effectiveId) }); },
  });
  const uploadMut = trpc.products.uploadImage.useMutation({
    onSuccess: () => utils.products.get.invalidate({ id: Number(effectiveId) }),
    onError: (e) => toast.error(e.message),
  });
  const deleteImgMut = trpc.products.deleteImage.useMutation({
    onSuccess: () => utils.products.get.invalidate({ id: Number(effectiveId) }),
    onError: (e) => toast.error(e.message),
  });

  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) { toast.error("品名和货号必填"); return; }
    if (isNew) createMut.mutate(form);
    else updateMut.mutate({ id: Number(id), ...form });
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || !effectiveId) return;
    for (const file of Array.from(files)) {
      const data = await fileToDataUrl(file);
      const base64 = data.split(",")[1];
      await uploadMut.mutateAsync({ productId: Number(effectiveId), filename: file.name, data: base64 });
    }
    toast.success("上传完成");
  };

  if (effectiveId && isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">加载中…</div>;
  }

  if (effectiveId && !product) {
    return <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-muted-foreground">
      <p>产品不存在</p>
      <Button variant="outline" onClick={() => navigate("/")}>返回</Button>
    </div>;
  }

  const images = product?.images ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* 顶部导航 */}
      <div className="mb-6 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-extrabold">{isNew ? "新增产品" : "编辑产品"}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 基本信息 */}
        <Card>
          <CardHeader><CardTitle className="text-base">基本信息</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><Label>品名 *</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} required /></div>
            <div><Label>货号 *</Label><Input value={form.sku} onChange={(e) => set("sku", e.target.value)} required /></div>
            <div><Label>规格</Label><Input value={form.spec} onChange={(e) => set("spec", e.target.value)} /></div>
            <div><Label>货架位置</Label><Input value={form.shelfLocation} onChange={(e) => set("shelfLocation", e.target.value)} /></div>
          </CardContent>
        </Card>

        {/* 库存与价格 */}
        <Card>
          <CardHeader><CardTitle className="text-base">库存与价格</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><Label>可用件数</Label><Input type="number" min={0} value={form.availablePieces} onChange={(e) => set("availablePieces", +e.target.value)} /></div>
            <div><Label>每件数量</Label><Input type="number" min={1} value={form.quantityPerPiece} onChange={(e) => set("quantityPerPiece", +e.target.value)} /></div>
            <div>
              <div className="flex items-center gap-2">
                <Label>进价</Label>
                {!isNew && (
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6"
                    onClick={() => toggleCostMut.mutate({ id: Number(id) })}>
                    {showCost ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                )}
              </div>
              <Input type="number" min={0} step={0.01} value={form.costPrice}
                onChange={(e) => set("costPrice", +e.target.value)}
                disabled={!isNew && !showCost} />
            </div>
            <div><Label>售价</Label><Input type="number" min={0} step={0.01} value={form.retailPrice} onChange={(e) => set("retailPrice", +e.target.value)} /></div>
            <div><Label>批发价</Label><Input type="number" min={0} step={0.01} value={form.wholesalePrice} onChange={(e) => set("wholesalePrice", +e.target.value)} /></div>
            <div className="hidden sm:block" /> {/* ponytail: empty spacer for grid alignment */}
          </CardContent>
        </Card>

        {/* 操作按钮 */}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={createMut.isPending || updateMut.isPending}>
            {isNew ? "创建" : "保存"}
          </Button>
          {!isNew && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive"><Trash2 className="mr-1 h-4 w-4" />删除</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>确认删除？</AlertDialogTitle>
                  <AlertDialogDescription>此操作不可撤销，产品及其所有图片将被永久删除。</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>取消</AlertDialogCancel>
                  <AlertDialogAction onClick={() => deleteMut.mutate({ id: Number(id) })}>确认删除</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </form>

      {/* 图片管理 */}
      {effectiveId && (
        <>
          <Separator className="my-8" />
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold">产品图片</h2>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-1 h-4 w-4" />上传图片
            </Button>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
              onChange={(e) => handleUpload(e.target.files)} />
          </div>
          {images.length > 0 ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((img, idx) => (
                <div key={img.id} className="group relative aspect-square overflow-hidden rounded-lg border-2 border-border">
                  <ZoomableImage
                    src={`/images/${img.filename}`}
                    title={product!.name}
                    images={images.map((i) => ({ src: `/images/${i.filename}`, title: product!.name }))}
                    index={idx}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => deleteImgMut.mutate({ id: img.id })}
                    className="absolute right-1 top-1 rounded-full bg-destructive p-1 text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">暂无图片，点击上方按钮上传</p>
          )}
        </>
      )}
    </div>
  );
}
