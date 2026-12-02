import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { api } from '../services/api';

function Settings() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState({
        companyProfitPercentage: 15,
        salaryProfitPercentage: 15
    });

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const response = await fetch('http://localhost:5005/api/settings');
            const data = await response.json();
            if (data.isSuccess) {
                setSettings({
                    companyProfitPercentage: data.data.companyProfitPercentage,
                    salaryProfitPercentage: data.data.salaryProfitPercentage
                });
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const response = await fetch('http://localhost:5005/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });
            const data = await response.json();
            if (data.isSuccess) {
                alert('Configurações salvas com sucesso!');
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            alert('Erro ao salvar configurações');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="text-center py-12">Carregando...</div>;
    }

    return (
        <div className="max-w-4xl">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-slate-900">Configurações Globais</h1>
                <p className="text-slate-600 mt-2">
                    Configure as margens de lucro padrão para todas as receitas
                </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            % Lucro Empresa (Reserva/Investimento)
                        </label>
                        <div className="flex items-center gap-4">
                            <input
                                type="number"
                                step="0.1"
                                value={settings.companyProfitPercentage}
                                onChange={(e) => setSettings({ ...settings, companyProfitPercentage: parseFloat(e.target.value) })}
                                className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                            />
                            <span className="text-2xl font-bold text-emerald-600 w-16">
                                {settings.companyProfitPercentage}%
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-2">
                            Percentual destinado para reserva e investimentos da empresa
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            % Lucro Salário (Pró-labore)
                        </label>
                        <div className="flex items-center gap-4">
                            <input
                                type="number"
                                step="0.1"
                                value={settings.salaryProfitPercentage}
                                onChange={(e) => setSettings({ ...settings, salaryProfitPercentage: parseFloat(e.target.value) })}
                                className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                            />
                            <span className="text-2xl font-bold text-emerald-600 w-16">
                                {settings.salaryProfitPercentage}%
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-2">
                            Percentual destinado para pró-labore (salário do proprietário)
                        </p>
                    </div>

                    <div className="pt-4 border-t border-slate-200">
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                            <p className="text-sm font-medium text-emerald-900">
                                Margem Total: {(settings.companyProfitPercentage + settings.salaryProfitPercentage).toFixed(1)}%
                            </p>
                            <p className="text-xs text-emerald-700 mt-1">
                                Esta margem será aplicada sobre o custo com taxas de cada receita
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        <Save size={20} />
                        {saving ? 'Salvando...' : 'Salvar Configurações'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Settings;
