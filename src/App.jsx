import axios from 'axios';
import React, { Component } from 'react';

import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Spinner from 'react-bootstrap/Spinner';
import Container from 'react-bootstrap/Container';
import Image from 'react-bootstrap/Image';

const MAX_PROMPT_LENGTH = 500;

class App extends Component {
  state = {
    isLoadingVisible: false,
    val: '',
    imgSrc: '',
    errorMsg: '',
  };

  showLoading = () => {
    this.setState({ isLoadingVisible: true, errorMsg: '' });
  };

  hideLoading = () => {
    this.setState({ isLoadingVisible: false });
  };

  handleChange = (e) => {
    this.setState({ val: e.target.value });
  };

  extractImageUrl = (data) => {
    if (typeof data === 'string') {
      return data.trim();
    }

    if (!data || typeof data !== 'object') return '';

    if (typeof data.url === 'string') return data.url.trim();

    if (typeof data.body === 'string') {
      const body = data.body.trim();
      try {
        const parsed = JSON.parse(body);
        return this.extractImageUrl(parsed);
      } catch {
        return body;
      }
    }

    return '';
  };

  handleSubmit = (e) => {
    e.preventDefault();
    const promptText = this.state.val.trim();

    if (!promptText) {
      this.setState({ errorMsg: 'Enter a prompt before submitting.' });
      return;
    }

    if (promptText.length > MAX_PROMPT_LENGTH) {
      this.setState({
        errorMsg: `Prompt must be ${MAX_PROMPT_LENGTH} characters or fewer.`,
      });
      return;
    }

    this.showLoading();

    const api =
      process.env.REACT_APP_API_URL ||
      (process.env.NODE_ENV === 'development' ? '/test/stabled' : '');

    if (!api) {
      this.setState({
        isLoadingVisible: false,
        errorMsg:
          'API URL is not configured. Set REACT_APP_API_URL in Vercel environment variables.',
      });
      return;
    }

    axios({
      method: 'POST',
      data: { data: promptText },
      headers: { 'Content-Type': 'application/json' },
      url: api,
      timeout: 120000,
    })
      .then((response) => {
        const imageUrl = this.extractImageUrl(response?.data);

        if (!/^https?:\/\//i.test(imageUrl) && !/^data:image\//i.test(imageUrl)) {
          throw new Error('The API returned an invalid image URL.');
        }

        this.setState({
          imgSrc: imageUrl,
          val: '',
          errorMsg: '',
        });
      })
      .catch((error) => {
        const responseError = error?.response?.data;
        const msg =
          (typeof responseError === 'object' && responseError?.error) ||
          (error?.code === 'ECONNABORTED'
            ? 'Image generation timed out. Please try again.'
            : error?.message) ||
          'Failed to generate image. Check that the API Gateway and backend are reachable.';
        this.setState({ errorMsg: msg, imgSrc: '' });
      })
      .finally(() => {
        this.hideLoading();
      });
  };

  render() {
    return (
      <Container className='p-5' id='container' name='container'>
        <h1>Welcome to Stable Diffusion AI</h1>
        <Form onSubmit={this.handleSubmit}>
          <Form.Group className='mb-3' controlId='searchQuery'>
            <Form.Label>Enter Text to convert Image</Form.Label>
            <Form.Control
              type='text'
              placeholder='Enter text to convert image'
              required
              autoFocus={true}
              name='searchQuery'
              value={this.state.val}
              onChange={this.handleChange}
              maxLength={MAX_PROMPT_LENGTH}
            />
            <Form.Text className='text-muted'>
              We'll attempt our best to create image you will love it!
            </Form.Text>
          </Form.Group>
          <Button
            variant='primary'
            type='submit'
            className='btn btn-primary btn-large centerButton'
            disabled={this.state.isLoadingVisible}
          >
            Submit
          </Button>

          {this.state.errorMsg && (
            <Alert variant='danger' className='mt-3'>
              {this.state.errorMsg}
            </Alert>
          )}

          {this.state.imgSrc && (
            <div className='mt-4'>
              <Image
                id='myImage'
                className='img-fluid shadow-4'
                src={this.state.imgSrc}
                alt='Generated Stable Diffusion output'
              />
            </div>
          )}
        </Form>
        {this.state.isLoadingVisible && (
          <div id='backdrop'>
            <Button variant='primary' disabled>
              <Spinner
                as='span'
                animation='grow'
                size='sm'
                role='status'
                aria-hidden='true'
                className='me-2'
              />
              Loading...
            </Button>
          </div>
        )}
        <footer className='mt-5 pt-3 border-top text-muted small'>
          Created by Devarsh Soni &middot;{' '}
          <a href='mailto:devarshsoni912@gmail.com'>devarshsoni912@gmail.com</a>
        </footer>
      </Container>
    );
  }
}

export default App;
