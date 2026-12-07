import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ActivationPage from './pages/ActivationPage.jsx'
import BackpropPage from './pages/BackpropPage.jsx'
import ByHandPage from './pages/ByHandPage.jsx'
import CharacterPage from './pages/CharacterPage.jsx'
import StepsPage from './pages/StepsPage.jsx'
import Home from './pages/Home.jsx'
import NeuronPage from './pages/NeuronPage.jsx'
import NetworkPage from './pages/NetworkPage.jsx'
import NotFound from './pages/NotFound.jsx'
import OverfittingPage from './pages/OverfittingPage.jsx'
import TrainingPage from './pages/TrainingPage.jsx'
import VectorsPage from './pages/VectorsPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="neuron" element={<NeuronPage />} />
        <Route path="activations" element={<ActivationPage />} />
        <Route path="by-hand" element={<ByHandPage />} />
        <Route path="training" element={<TrainingPage />} />
        <Route path="network" element={<NetworkPage />} />
        <Route path="characters" element={<CharacterPage />} />
        <Route path="steps" element={<StepsPage />} />
        <Route path="backprop" element={<BackpropPage />} />
        <Route path="overfitting" element={<OverfittingPage />} />
        <Route path="vectors" element={<VectorsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
