import { createFileRoute, Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SessionsTable, PageFooter } from '@/components/medical/dashboard-parts';
export const Route=createFileRoute('/historico')({head:()=>({meta:[{title:'Histórico de simulações | Clínica Virtual'},{name:'description',content:'Acompanhe seus atendimentos simulados e reveja suas práticas clínicas.'},{property:'og:title',content:'Histórico de simulações | Clínica Virtual'},{property:'og:description',content:'Seu percurso de aprendizado e prática clínica.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:History});
function History(){return <main className="page"><div className="page-heading"><div><h1>Seu caminho até aqui.</h1><p className="subtext">Atendimentos desta sessão e exemplos demonstrativos. Os dados não são salvos após recarregar.</p></div><Button asChild><Link to="/simulacao"><Plus/>Nova simulação</Link></Button></div><SessionsTable/><PageFooter/></main>}
