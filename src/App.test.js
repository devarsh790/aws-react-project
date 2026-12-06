import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import axios from 'axios';
import App from './App';

jest.mock('axios', () => ({
  __esModule: true,
  default: jest.fn(),
}));

test('renders Stable Diffusion AI heading and prompt input', () => {
  render(<App />);
  expect(screen.getByText(/Welcome to Stable Diffusion AI/i)).toBeInTheDocument();
  expect(screen.getByPlaceholderText(/Enter text to convert image/i)).toBeInTheDocument();
});

test('shows an image URL returned through an API Gateway body', async () => {
  process.env.REACT_APP_API_URL = 'https://api.example.com/test/stabled';
  axios.mockResolvedValue({
    data: { body: JSON.stringify({ url: 'https://images.example.com/result.png' }) },
  });

  render(<App />);
  fireEvent.change(screen.getByPlaceholderText(/Enter text to convert image/i), {
    target: { value: 'sunset over mountains' },
  });
  fireEvent.click(screen.getByRole('button', { name: /submit/i }));

  await waitFor(() => {
    expect(screen.getByAltText(/Generated Stable Diffusion output/i)).toHaveAttribute(
      'src',
      'https://images.example.com/result.png'
    );
  });
});
