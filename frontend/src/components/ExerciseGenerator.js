import React, { useState, useRef } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Upload, Image as ImageIcon, X, Sparkles, FileText, BookOpen, Lightbulb, File } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { InlineMath, BlockMath } from 'react-katex';
import { BACKEND_URL } from '../lib/backendUrl';
import FormulaMatematica from './FormulaMatematica';

const API = `${BACKEND_URL}/api`;

export default function ExerciseGenerator() {
  const [activeMode, setActiveMode] = useState('similar'); // similar or create
  const [exerciseInput, setExerciseInput] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [fileType, setFileType] = useState(null); // 'image' or 'pdf'
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedExercises, setGeneratedExercises] = useState([]);
  const [numberOfExercises, setNumberOfExercises] = useState(3);
  const fileInputRef = useRef(null);

  const renderMathContent = (content) => {
    if (!content) return null;

    const parts = [];
    let lastIndex = 0;
    // Properly escaped regex for math detection
    const mathRegex = /(\$\$)(.*?)\1|(\$)(.*?)\3/g;
    let match;

    while ((match = mathRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <span key={`text-${lastIndex}`}>
            {content.substring(lastIndex, match.index)}
          </span>
        );
      }

      let mathContent;
      let isDisplay;

      if (match[1]) { // $$ case
        mathContent = match[2];
        isDisplay = true;
      } else { // $ case
        mathContent = match[4];
        isDisplay = false;
      }

      if (isDisplay) {
        parts.push(
          <div key={`math-${match.index}`} className="my-4">
            <BlockMath math={mathContent} />
          </div>
        );
      } else {
        parts.push(
          <span key={`math-${match.index}`}>
            <InlineMath math={mathContent} />
          </span>
        );
      }

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push(
        <span key={`text-${lastIndex}`}>
          {content.substring(lastIndex)}
        </span>
      );
    }

    return parts.length > 0 ? parts : content;
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';
      
      if (!isImage && !isPdf) {
        toast.error('Por favor, selecione uma imagem ou PDF');
        return;
      }

      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error('Arquivo muito grande. Máximo: 10MB');
        return;
      }

      setSelectedFile(file);
      setFileType(isImage ? 'image' : 'pdf');

      if (isImage) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        // For PDF, show file info
        setFilePreview(`📄 ${file.name}`);
      }
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setFileType(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const generateExercises = async () => {
    if (!exerciseInput.trim() && !selectedFile) {
      toast.error('Digite um exercício ou faça upload de uma imagem/PDF');
      return;
    }

    setIsGenerating(true);

    try {
      const formData = new FormData();
      formData.append('reference_text', exerciseInput);
      formData.append('number_of_exercises', numberOfExercises.toString());
      formData.append('mode', activeMode);
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const response = await axios.post(`${API}/exercises/generate`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 30000
      });

      if (response.data?.exercises?.length > 0) {
        setGeneratedExercises(response.data.exercises);
        toast.success(`${response.data.exercises.length} exercícios gerados com IA!`);
        setIsGenerating(false);
        return;
      } else {
        throw new Error('No exercises returned from API');
      }
    } catch (backendError) {
      console.warn('Backend generation failed:', backendError.message);
      toast.error('Falha ao gerar exercícios online. Verifique sua conexão e tente novamente.');
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Mode Selection */}
      <div className="mb-6 flex gap-3">
        <button
          onClick={() => setActiveMode('similar')}
          className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
            activeMode === 'similar'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-white/5 text-gray-400 hover:bg-white/10'
          }`}
          data-testid="mode-similar-btn"
        >
          <Lightbulb className="inline mr-2" size={20} />
          Exercícios Semelhantes
        </button>
        
        <button
          onClick={() => setActiveMode('create')}
          className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
            activeMode === 'create'
              ? 'bg-green-600 text-white shadow-lg'
              : 'bg-white/5 text-gray-400 hover:bg-white/10'
          }`}
          data-testid="mode-create-btn"
        >
          <Sparkles className="inline mr-2" size={20} />
          Criar Exercícios Novos
        </button>
      </div>

      {/* Input Section */}
      <Card className="bg-black/40 backdrop-blur-xl border-white/10 p-6 mb-6">
        <h3 className="text-xl font-bold text-white mb-4">
          {activeMode === 'similar' ? '📚 Exercício de Referência' : '✨ Criar Exercícios Personalizados'}
        </h3>
        
        <p className="text-gray-400 text-sm mb-4">
          {activeMode === 'similar' 
            ? 'Forneça um exercício exemplo (texto, imagem ou PDF) para gerar exercícios semelhantes' 
            : 'Descreva o tipo de exercício que deseja criar ou envie uma imagem/PDF de exemplo'}
        </p>

        {/* Text Input */}
        <div className="mb-4">
          <label className="block text-gray-300 text-sm font-medium mb-2">
            <FileText className="inline mr-1" size={16} />
            Exercício em Texto
          </label>
          <textarea
            value={exerciseInput}
            onChange={(e) => setExerciseInput(e.target.value)}
            placeholder="Cole ou digite um exercício exemplo..."
            className="w-full h-32 bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none"
            data-testid="exercise-input"
          />
        </div>

        {/* File Upload (Image or PDF) */}
        <div className="mb-4">
          <label className="block text-gray-300 text-sm font-medium mb-2">
            <Upload className="inline mr-1" size={16} />
            Ou faça upload de uma imagem ou PDF
          </label>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileSelect}
            className="hidden"
          />

          {filePreview ? (
            <div className="relative inline-block">
              {fileType === 'image' ? (
                <img 
                  src={filePreview} 
                  alt="Preview" 
                  className="max-w-xs rounded-lg border border-white/20"
                />
              ) : (
                <div className="bg-red-900/30 border border-red-500/50 rounded-lg p-6 flex items-center gap-3 max-w-xs">
                  <File size={32} className="text-red-400" />
                  <div>
                    <p className="text-red-300 font-medium text-sm">{filePreview}</p>
                    <p className="text-gray-400 text-xs">PDF selecionado</p>
                  </div>
                </div>
              )}
              <button
                onClick={clearFile}
                className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition"
                data-testid="clear-file-btn"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-8 border-2 border-dashed border-white/20 rounded-lg hover:border-blue-500 hover:bg-white/5 transition flex flex-col items-center justify-center text-gray-400 hover:text-white"
              data-testid="upload-file-btn"
            >
              <Upload size={32} className="mb-2" />
              <span>Clique para fazer upload de uma imagem ou PDF</span>
              <span className="text-xs mt-1">PNG, JPG, WebP, PDF até 10MB</span>
            </button>
          )}
        </div>

        {/* Number of Exercises */}
        <div className="mb-4">
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Quantidade de exercícios
          </label>
          <select
            value={numberOfExercises}
            onChange={(e) => setNumberOfExercises(Number(e.target.value))}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-blue-500 outline-none"
            data-testid="number-select"
          >
            <option value={1}>1 exercício</option>
            <option value={3}>3 exercícios</option>
            <option value={5}>5 exercícios</option>
            <option value={10}>10 exercícios</option>
          </select>
        </div>

        {/* Generate Button */}
        <Button
          onClick={generateExercises}
          disabled={isGenerating || (!exerciseInput.trim() && !selectedFile)}
          className={`w-full py-3 text-lg font-semibold ${
            activeMode === 'similar' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'
          }`}
          data-testid="generate-btn"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white inline-block mr-2" />
              Gerando exercícios...
            </>
          ) : (
            <>
              <Sparkles className="inline mr-2" size={20} />
              Gerar {numberOfExercises} Exercício{numberOfExercises > 1 ? 's' : ''}
            </>
          )}
        </Button>
      </Card>

      {/* Generated Exercises */}
      {generatedExercises.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-2xl font-bold text-white mb-4">
            <BookOpen className="inline mr-2" size={24} />
            Exercícios Gerados ({generatedExercises.length})
          </h3>

          {generatedExercises.map((exercise, index) => (
            <Card 
              key={index} 
              className="bg-black/40 backdrop-blur-xl border-white/10 p-6"
              data-testid={`exercise-card-${index}`}
            >
              {/* Exercise Header */}
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-bold text-white">
                  Exercício {index + 1}
                </h4>
                <Badge className="bg-blue-600">
                  {exercise.difficulty || 'Médio'}
                </Badge>
              </div>

              {/* Question */}
              <div className="bg-white/5 rounded-lg p-4 mb-4">
                <p className="text-gray-300 leading-relaxed">
                  {renderMathContent(exercise.question)}
                </p>
              </div>

              {/* Options */}
              {exercise.options && (
                <div className="space-y-2 mb-4">
                  {exercise.options.map((option, optIndex) => (
                    <div
                      key={optIndex}
                      className="bg-white/5 rounded-lg p-3 border border-white/10 hover:border-blue-500/50 transition"
                    >
                      <span className="text-blue-400 font-medium mr-2">
                        {String.fromCharCode(65 + optIndex)}
                      </span>
                      <span className="text-gray-300">
                        {renderMathContent(option)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Solution */}
              {exercise.solution && (
                <details className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
                  <summary className="cursor-pointer text-green-400 font-medium text-lg mb-2">
                    ✓ Ver Resposta e Resolução Completa
                  </summary>
                  
                  <div className="mt-4 space-y-4">
                    {/* Correct Answer */}
                    <div className="bg-green-600/20 border border-green-500/50 rounded-lg p-3">
                      <p className="text-green-300">
                        <strong className="text-green-400">✓ Resposta Correta:</strong> {exercise.correct_answer}
                      </p>
                      {exercise.solution.final_answer && (
                        <p className="text-gray-300 text-sm mt-2">
                          {exercise.solution.final_answer}
                        </p>
                      )}
                    </div>

                    {/* Prerequisites */}
                    {exercise.solution.prerequisites && exercise.solution.prerequisites.length > 0 && (
                      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
                        <h5 className="text-blue-400 font-semibold mb-3 flex items-center">
                          <BookOpen className="inline mr-2" size={18} />
                          O que você precisa saber:
                        </h5>
                        <div className="space-y-2">
                          {exercise.solution.prerequisites.map((prereq, idx) => (
                            <div key={idx} className="bg-blue-800/20 rounded p-2">
                              <p className="text-blue-300 font-medium text-sm">
                                • {renderMathContent(prereq.topic)}
                              </p>
                              <p className="text-gray-400 text-xs ml-4 mt-1">
                                {renderMathContent(prereq.description)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Steps */}
                    {exercise.solution.steps && exercise.solution.steps.length > 0 && (
                      <div>
                        <h5 className="text-green-400 font-semibold mb-3">
                          📝 Resolução Passo a Passo:
                        </h5>
                        <div className="space-y-3">
                          {exercise.solution.steps.map((step, stepIdx) => (
                            <div 
                              key={stepIdx}
                              className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4"
                            >
                              <h6 className="text-purple-400 font-semibold mb-2 flex items-center">
                                <span className="bg-purple-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm mr-2">
                                  {stepIdx + 1}
                                </span>
                                {step.title}
                              </h6>
                              <p className="text-gray-300 text-sm leading-relaxed mb-2">
                                {renderMathContent(step.content)}
                              </p>
                              {step.calculation && (
                                <div className="bg-black/30 rounded p-2 mt-2 font-mono text-sm text-blue-300">
                                  {renderMathContent(step.calculation)}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Legacy simple solution (fallback) */}
                    {typeof exercise.solution === 'string' && (
                      <div className="text-gray-300 space-y-2">
                        <p className="text-sm leading-relaxed">
                          {renderMathContent(exercise.solution)}
                        </p>
                      </div>
                    )}
                  </div>
                </details>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isGenerating && generatedExercises.length === 0 && (
        <Card className="bg-black/40 backdrop-blur-xl border-white/10 p-12 text-center">
          <Sparkles size={64} className="mx-auto mb-4 text-gray-600" />
          <p className="text-gray-400 text-lg">
            Nenhum exercício gerado ainda
          </p>
          <p className="text-gray-500 text-sm mt-2">
            Preencha os campos acima e clique em gerar para começar
          </p>
        </Card>
      )}
    </div>
  );
}
