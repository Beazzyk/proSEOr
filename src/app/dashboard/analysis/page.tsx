import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AnalysisPage() {
  return (
    <div>
      <h1 className="text-[20px] font-semibold mb-6">Analyze a Page</h1>
      <div className="flex gap-2 max-w-[480px]">
        <Input
          placeholder="https://example.com"
          className="flex-1"
          disabled
        />
        <Button disabled>
          <Search className="h-4 w-4 mr-2" />
          Analyze Page
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Paste any public URL to get your SEO score and AI recommendations.
      </p>
    </div>
  );
}
