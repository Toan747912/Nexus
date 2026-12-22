"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/components/ui/button";
import {
  listAvailableAiModels,
  testSelectedAiModel,
  type AvailableAiModel,
} from "../actions/ai-model-actions";

interface AiModelSelectorProps {
  selected: AvailableAiModel | null;
  onSelect: (model: AvailableAiModel) => void;
  onVerified: (model: AvailableAiModel) => void;
}

interface ModelPickerControlsProps {
  models: AvailableAiModel[];
  selected: AvailableAiModel | null;
  isScanning: boolean;
  isTesting: boolean;
  onScan: () => void;
  onTest: () => void;
  onSelect: (model: AvailableAiModel) => void;
}

function ModelPickerControls(props: ModelPickerControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={props.onScan} disabled={props.isScanning || props.isTesting}>
        {props.isScanning ? "Đang quét..." : "Quét model AI"}
      </Button>
      {props.models.length > 0 && (
        <select aria-label="Chọn model AI" disabled={props.isTesting || props.isScanning}
          value={props.selected ? `${props.selected.provider}:${props.selected.id}` : ""}
          onChange={(event) => {
            const found = props.models.find((model) => `${model.provider}:${model.id}` === event.target.value);
            if (found) props.onSelect(found);
          }}
          className="min-h-8 flex-1 rounded-lg border bg-card px-2.5 text-xs sm:text-sm">
          {props.models.map((model) => (
            <option key={`${model.provider}:${model.id}`} value={`${model.provider}:${model.id}`}>
              {model.label}
            </option>
          ))}
        </select>
      )}
      {props.selected && (
        <Button type="button" variant="secondary" size="sm" onClick={props.onTest} disabled={props.isTesting || props.isScanning}>
          {props.isTesting ? "Đang kiểm tra..." : "Kiểm tra model"}
        </Button>
      )}
    </div>
  );
}

export function AiModelSelector({ selected, onSelect, onVerified }: AiModelSelectorProps) {
  const [models, setModels] = useState<AvailableAiModel[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, startScan] = useTransition();
  const [isTesting, startTest] = useTransition();

  function handleScan() {
    setError(null);
    setStatusMsg(null);
    startScan(async () => {
      const res = await listAvailableAiModels();
      if (!res.success) return setError(res.message);
      setModels(res.data);
      if (res.data.length === 0) return setError("Không tìm thấy model nào từ khóa API hiện có.");
      if (!selected && res.data[0]) onSelect(res.data[0]);
      setStatusMsg(`Đã quét được ${res.data.length} model khả dụng.`);
    });
  }

  function handleTest() {
    if (!selected) return;
    setError(null);
    setStatusMsg(null);
    startTest(async () => {
      const res = await testSelectedAiModel({
        provider: selected.provider,
        modelId: selected.id,
      });
      if (!res.success) return setError(res.message);
      onVerified(selected);
      setStatusMsg(`Model ổn định (${res.data.latencyMs}ms). Có thể dùng ngay.`);
    });
  }

  return (
    <div className="space-y-2.5 rounded-xl border bg-background/60 p-3.5 text-sm">
      <ModelPickerControls models={models} selected={selected} isScanning={isScanning}
        isTesting={isTesting} onScan={handleScan} onTest={handleTest} onSelect={onSelect} />
      {statusMsg && <p className="text-xs text-emerald-700">{statusMsg}</p>}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
