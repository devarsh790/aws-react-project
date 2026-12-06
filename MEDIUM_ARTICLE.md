# Building a Stable Diffusion Full-Stack Application with React and AWS

## Introduction

This project demonstrates a text-to-image workflow where a React frontend sends a prompt to AWS API Gateway. Lambda invokes a SageMaker Stable Diffusion endpoint, writes the generated PNG to Amazon S3, and returns a temporary pre-signed URL to the browser.

## Architecture

```text
React (Vercel)
  -> API Gateway
  -> AWS Lambda
  -> SageMaker Stable Diffusion endpoint
  -> Amazon S3
  <- temporary image URL
```

## Frontend

The React interface preserves a simple prompt form and image display. Development can use a local mock preview, while production selects the API URL from the `REACT_APP_API_URL` environment variable.

Never place AWS access keys in a React environment variable. Create React App values are included in public browser bundles.

## Backend

The Lambda handler:

- parses direct and API Gateway proxy requests
- validates prompt length
- invokes the SageMaker endpoint
- converts the result to PNG
- uploads it under a UUID-based S3 key
- returns a temporary signed URL
- returns structured JSON errors

## Deploying the frontend

The project is prepared for Vercel with a Create React App build configuration. Set `REACT_APP_API_URL` in Vercel to the API Gateway POST endpoint. Configure CORS on API Gateway for the final Vercel domain.

## Security and cost considerations

SageMaker endpoints are billed while provisioned. Add authentication, API throttling, request quotas, S3 lifecycle rules, and endpoint shutdown controls before exposing the application publicly. Keep AWS credentials in IAM roles, never in GitHub or React code.

## Repository links

Replace these placeholders with your final public links:

- Live demo: `https://YOUR-PROJECT.vercel.app`
- GitHub repository: `https://github.com/devarsh790/aws-react-project`

## Conclusion

This architecture separates the browser-facing React app from AWS inference and storage. It is suitable for demonstrations and learning, but production use needs authentication, abuse prevention, observability, and explicit cost controls.
