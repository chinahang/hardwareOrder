import { BrowserRouter, Routes, Route } from "react-router";
import { TRPCProvider } from "@/providers/trpc";
import { Toaster } from "sonner";
import { LightboxProvider } from "@/components/ImageLib";
import Gallery from "@/pages/Gallery";
import ProductDetail from "@/pages/ProductDetail";

export default function App() {
  return (
    <TRPCProvider>
      <LightboxProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Gallery />} />
            <Route path="/product/:id" element={<ProductDetail />} />
          </Routes>
          <Toaster richColors position="top-center" />
        </BrowserRouter>
      </LightboxProvider>
    </TRPCProvider>
  );
}
