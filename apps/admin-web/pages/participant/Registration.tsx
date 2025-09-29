import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import MobileLayout from '../../components/layout/MobileLayout';
import { Input, Select, Button } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { CheckCircle } from 'lucide-react';
import { selfRegister } from '../../services/registrationsService';
import { useNotify } from '../../components/ui/notify';
import { useGlobalError } from '../../components/ui/GlobalError';
import { getEvent } from '../../services/eventsService';

const Registration: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { onLogout } = useOutletContext<{ onLogout: () => void }>();
    const [event, setEvent] = useState<any | null>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const notify = useNotify();
    const { show: showGlobalError } = useGlobalError();
    // form fields
    const [name, setName] = useState('');
    const [mobile, setMobile] = useState('');
    const [email, setEmail] = useState('');
    const [age, setAge] = useState<string>('');
    const [gender, setGender] = useState('Male');
    const [category, setCategory] = useState('General');

    useEffect(() => {
        (async () => {
            if (!id) return;
            try { const ev = await getEvent(id); setEvent(ev); }
            catch { setEvent(null); }
        })();
    }, [id]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!event) return;
        setLoading(true);
        setError(null);
        try {
            const payload = {
                eventId: event.id,
                name: name.trim(),
                mobile: mobile.trim(),
                email: email.trim() || undefined,
                age: age ? Number(age) : undefined,
                gender: gender as any,
                category: category as any,
            };
            if (!payload.name || !payload.mobile) {
                setError('Name and Mobile are required');
                setLoading(false);
                return;
            }
            await selfRegister(payload);
            notify.success('Registration submitted');
            setIsSubmitted(true);
        } catch (err: any) {
            const msg = err?.message || 'Registration failed';
            setError(msg);
            notify.error(msg);
            showGlobalError({ title: 'Registration failed', message: msg, kind: 'error' });
        } finally {
            setLoading(false);
        }
    };

    if (!event) {
        return (
             <MobileLayout title="Error" showBackButton onBack={() => navigate('/discover')} showUserMenu onLogout={onLogout}>
                <p>Event not found.</p>
            </MobileLayout>
        )
    }

    if (isSubmitted) {
        return (
            <MobileLayout title="Registration Successful" showBackButton onBack={() => navigate(`/event/${id}`)} showUserMenu onLogout={onLogout}>
                <div className="flex flex-col items-center justify-center h-full text-center">
                    <CheckCircle className="w-24 h-24 text-green-500 mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Thank You!</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">You have successfully registered for "{event.title}".</p>
                    <Button onClick={() => navigate(`/event/${id}`)}>Back to Event Details</Button>
                </div>
            </MobileLayout>
        );
    }
    

    return (
        <MobileLayout title={`Register: ${event.title}`} showBackButton onBack={() => navigate(`/event/${id}`)} showUserMenu onLogout={onLogout}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">Please fill out the form below to register.</p>
                {error && <p className="text-red-600 text-sm">{error}</p>}
                <Input label="Full Name" id="name" required value={name} onChange={(e) => setName(e.target.value)} />
                <Input label="Mobile Number" id="mobile" type="tel" required value={mobile} onChange={(e) => setMobile(e.target.value)} />
                <Input label="Email Address" id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Age" id="age" type="number" value={age} onChange={(e) => setAge(e.target.value)} />
                    <Select label="Gender" id="gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                        <option>Prefer not to say</option>
                    </Select>
                </div>
                <Select label="Category (Optional)" id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option>General</option>
                    <option>SC/ST</option>
                    <option>Youth</option>
                    <option>Women</option>
                </Select>
                <div className="pt-4">
                    <LoadingButton type="submit" className="w-full" size="lg" loading={loading}>Submit Registration</LoadingButton>
                </div>
            </form>
        </MobileLayout>
    );
};

export default Registration;
