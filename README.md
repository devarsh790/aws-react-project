# Stable Diffusion AI Full-Stack Application

**Author:** Devarsh Soni ([devarshsoni912@gmail.com](mailto:devarshsoni912@gmail.com))
**Repository:** [https://github.com/devarsh790/aws-react-project](https://github.com/devarsh790/aws-react-project)

A React text-to-image interface integrated with AWS API Gateway, Lambda, SageMaker, and S3.

- [Deployment guide](DEPLOYMENT.md)
- [Medium article draft](MEDIUM_ARTICLE.md)
- [AWS SAM template](template.yaml)
- [Frontend environment variables](.env.example)

## Running locally

```powershell
npm ci
npm start
```

For a local placeholder server:

```powershell
npm run server
```

The local server does not generate fake AI images or create AWS resources.

## Production architecture

```text
React / Vercel -> API Gateway -> Lambda -> SageMaker -> S3
```

Set `REACT_APP_API_URL` in Vercel to the real API Gateway invoke URL. Set Lambda environment variables `AWS_SM_EP`, `OUT_S3_BUCKET_NAME`, and `ALLOWED_ORIGIN`.

Do not store AWS access keys in React or GitHub. SageMaker endpoints may be billable while running.
