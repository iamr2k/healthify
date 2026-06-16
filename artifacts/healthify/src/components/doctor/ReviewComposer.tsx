import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addReview } from "@/lib/firestore";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import type { AppUser } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { Image, Mic, MicOff, X, Square } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  patientId: string;
  currentUser: AppUser;
}

export default function ReviewComposer({ open, onClose, patientId, currentUser }: Props) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setIsRecording(true);
    } catch {
      toast({ title: "Microphone access denied", variant: "destructive" });
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleSave = async () => {
    if (!text && !imageFile && !audioBlob) {
      toast({ title: "Add some content first", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      let uploadedImageUrl: string | undefined;
      let uploadedAudioUrl: string | undefined;

      if (imageFile) {
        const imgRef = ref(storage, `users/${patientId}/reviews/${Date.now()}_${imageFile.name}`);
        await uploadBytes(imgRef, imageFile);
        uploadedImageUrl = await getDownloadURL(imgRef);
      }

      if (audioBlob) {
        const audioRef = ref(storage, `users/${patientId}/reviews/${Date.now()}_voice.webm`);
        await uploadBytes(audioRef, audioBlob);
        uploadedAudioUrl = await getDownloadURL(audioRef);
      }

      await addReview(patientId, {
        patientId,
        text: text || undefined,
        imageUrl: uploadedImageUrl,
        audioUrl: uploadedAudioUrl,
        createdBy: currentUser.uid,
        createdByName: currentUser.name,
        createdAt: new Date().toISOString(),
      });

      toast({ title: "Review posted" });
      setText("");
      setImageFile(null);
      setImagePreview(null);
      setAudioBlob(null);
      setAudioUrl(null);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error";
      toast({ title: "Error posting review", description: msg, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="glass rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Review</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <Textarea
            data-testid="textarea-review"
            placeholder="Write your clinical notes or observations..."
            className="min-h-[120px] rounded-2xl bg-background/50 resize-none"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          {imagePreview && (
            <div className="relative">
              <img src={imagePreview} alt="Preview" className="w-full max-h-48 object-cover rounded-2xl" />
              <button
                onClick={() => { setImageFile(null); setImagePreview(null); }}
                className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {audioUrl && (
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/30">
              <audio src={audioUrl} controls className="flex-1 h-8" />
              <button onClick={() => { setAudioBlob(null); setAudioUrl(null); }} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-3">
            <label className="cursor-pointer flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <Image className="w-5 h-5" />
              <span>Photo</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </label>

            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              className={`flex items-center gap-2 text-sm transition-colors ${isRecording ? "text-destructive" : "text-muted-foreground hover:text-foreground"}`}
            >
              {isRecording ? (
                <>
                  <Square className="w-5 h-5 fill-destructive" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" />
                  <span>Voice</span>
                </>
              )}
            </button>

            <div className="flex-1" />
            <Button onClick={handleSave} disabled={saving || (!text && !imageFile && !audioBlob)} className="rounded-xl">
              {saving ? "Posting..." : "Post Review"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
