import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { createGrievance } from '../../api/grievances';
import { getMunicipalities } from '../../api/municipalities';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { UploadCloud, X, MapPin, AlertCircle, FileText, Crosshair, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CitizenPortal() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const defaultMuniId =
    typeof user?.municipality === 'object'
      ? user?.municipality?._id || ''
      : user?.municipality || '';

  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [municipality, setMunicipality] = useState(defaultMuniId);
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [coords, setCoords] = useState({ latitude: null, longitude: null });
  const [municipalities, setMunicipalities] = useState([]);
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (defaultMuniId) {
      setMunicipality((prev) => prev || defaultMuniId);
    }
  }, [defaultMuniId]);

  useEffect(() => {
    getMunicipalities()
      .then((list) => {
        setMunicipalities(list);
        if (!defaultMuniId && list.length === 1) {
          setMunicipality((prev) => prev || list[0]._id);
        }
      })
      .catch(() => {});
  }, [defaultMuniId]);

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const valid = selected.filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 5MB`);
        return false;
      }
      return true;
    });

    if (files.length + valid.length > 5) {
      toast.error('Maximum 5 images allowed');
    }
    const combined = [...files, ...valid].slice(0, 5);
    setFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
    e.target.value = '';
  };

  const removeFile = (index) => {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latitude = Number(pos.coords.latitude.toFixed(6));
        const longitude = Number(pos.coords.longitude.toFixed(6));
        setCoords({ latitude, longitude });
        setIsLocating(false);
        toast.success('GPS coordinates attached');
      },
      () => {
        setIsLocating(false);
        toast.error('Unable to retrieve GPS location');
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 5) {
      setError('Title must be at least 5 characters');
      return;
    }
    if (!address.trim()) {
      setError('Location address is required');
      return;
    }
    if (!municipality) {
      setError('Please select a Municipal Corporation');
      return;
    }
    if (description.trim().length < 20) {
      setError('Description must be at least 20 characters');
      return;
    }

    const locationPayload = {
      address: address.trim(),
      ...(city.trim() ? { city: city.trim() } : {}),
      ...(coords.latitude !== null ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
    };

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('location', JSON.stringify(locationPayload));
    formData.append('municipality', municipality);
    files.forEach((f) => formData.append('images', f));

    setIsSubmitting(true);
    try {
      await createGrievance(formData);
      window.dispatchEvent(new Event('notifications-updated'));
      toast.success('Grievance reported and routed!');
      navigate('/citizen/grievances');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit grievance';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Report an Issue</h1>
        <p className="text-gray-400">
          Our AI automatically categorizes, prioritizes, and routes your grievance to the right department.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-danger/10 border border-danger/30 text-danger flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <Card className="p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Issue Title</label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Broken streetlight on Main St"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-300">Location / Landmark</label>
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={isLocating}
                    className="text-xs text-primary hover:text-primaryFocus flex items-center gap-1"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    {isLocating ? 'Locating...' : coords.latitude !== null ? 'GPS Attached' : 'Attach GPS'}
                  </button>
                </div>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Block C, Sector 14"
                    className="pl-10"
                    required
                  />
                </div>
                {coords.latitude !== null && (
                  <p className="text-[11px] text-primary mt-1">
                    GPS: {coords.latitude}, {coords.longitude}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">City / Ward (Optional)</label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Municipal Corporation</label>
                <select
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="flex h-12 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                  required
                >
                  <option value="" disabled className="bg-surface text-gray-400">Select Jurisdiction</option>
                  {municipalities.map((m) => (
                    <option key={m._id} value={m._id} className="bg-surface text-white">
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Detailed Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  className="flex w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  placeholder="Describe the issue and any safety risks (minimum 20 characters)..."
                  required
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-gray-300">Photo Evidence</label>
                  <span className="text-xs text-gray-500">{files.length}/5 images</span>
                </div>
                <div className="border-2 border-dashed border-white/20 rounded-lg p-5 bg-black/20 text-center">
                  {previews.length > 0 ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        {previews.map((src, idx) => (
                          <div key={idx} className="relative h-24 rounded-lg overflow-hidden border border-white/10">
                            <img src={src} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removeFile(idx)}
                              className="absolute top-1 right-1 p-1 bg-danger rounded-full text-white"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      {files.length < 5 && (
                        <label className="inline-block text-xs text-primary font-semibold cursor-pointer hover:underline">
                          + Add more photos
                          <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
                        </label>
                      )}
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <UploadCloud className="mx-auto h-10 w-10 text-gray-500 mb-2" />
                      <p className="text-sm text-primary font-semibold">Click to upload photos</p>
                      <p className="text-xs text-gray-500 mt-1">PNG, JPG, WEBP, GIF up to 5MB each (max 5)</p>
                      <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
                    </label>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex justify-end">
            <Button type="submit" variant="ai" size="lg" isLoading={isSubmitting}>
              Submit to AI Routing
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
